// Prueba de la Fase 2 contra la base real (datos de prueba con correos @example.com, se borran al final).
// Corre en el servidor:  bash scripts/probar-fase2.sh
import { and, eq, like, sql } from "drizzle-orm";
import { db } from "@/db";
import { listaEspera, pedidos, productos } from "@/db/schema";
import { avisarListaEspera, cambiarEstado, nuevoCodigo, nuevoToken, pagarPedido } from "@/lib/pedidos";

let fallas = 0;
function ver(cond: unknown, msg: string) {
  console.log(`${cond ? "ok  " : "FALLA"} ${msg}`);
  if (!cond) fallas++;
}
const estadoDe = async (id: number) => (await db.select().from(pedidos).where(eq(pedidos.id, id)))[0].estado;

async function crear(slug: string, cantidad: number) {
  const [p] = await db.select().from(productos).where(eq(productos.slug, slug));
  const [n] = await db
    .insert(pedidos)
    .values({
      codigo: nuevoCodigo(),
      token: nuevoToken(),
      productoId: p.id,
      productoNombre: p.nombre,
      productoSlug: p.slug,
      tipo: p.estado === "preventa" ? "reserva" : "compra",
      cantidad,
      precioUnitCentimos: p.precioCentimos,
      adelantoUnitCentimos: p.estado === "preventa" ? p.adelantoCentimos : null,
      nombre: "Prueba Automática",
      correo: "fase2@example.com",
      celular: "900000000",
    })
    .returning();
  return n;
}

async function main() {
  const [pre] = await db.select().from(productos).where(and(eq(productos.estado, "preventa"), sql`reserva_hasta >= current_date`)).limit(1);
  console.log(`— preventa completa con ${pre.slug}`);
  const r = await crear(pre.slug, 1);
  ver("ok" in (await pagarPedido(r.id, { pasarela: "simulada", aprobar: true })), "adelanto aprobado");
  ver((await estadoDe(r.id)) === "adelanto_pagado", "estado adelanto_pagado");
  ver("error" in (await pagarPedido(r.id, { pasarela: "simulada", aprobar: true })), "no se puede pagar dos veces");
  ver(!!(await cambiarEstado(r.id, "saldo_pendiente")).error, "no salta de adelanto a saldo");
  ver(!(await cambiarEstado(r.id, "en_produccion")).error, "pasa a producción");
  ver(!(await cambiarEstado(r.id, "saldo_pendiente")).error, "llegó a Lima: saldo pendiente");
  ver("error" in (await pagarPedido(r.id, { pasarela: "simulada", aprobar: false })), "saldo rechazado");
  ver((await estadoDe(r.id)) === "saldo_pendiente", "sigue con saldo pendiente tras el rechazo");
  ver("ok" in (await pagarPedido(r.id, { pasarela: "simulada", aprobar: true })), "saldo aprobado");
  ver((await estadoDe(r.id)) === "pagado", "pagado completo");
  ver(!(await cambiarEstado(r.id, "enviado")).error && !(await cambiarEstado(r.id, "entregado")).error, "enviado y entregado");
  ver(!!(await cambiarEstado(r.id, "cancelado")).error, "un entregado no se cancela");

  const [conStock] = await db.select().from(productos).where(and(eq(productos.estado, "en_stock"), sql`stock between 2 and 3`)).limit(1);
  const stock0 = conStock.stock;
  console.log(`— carrera por el último stock de ${conStock.slug} (stock ${stock0})`);
  const a = await crear(conStock.slug, stock0);
  const b = await crear(conStock.slug, stock0);
  const [ra, rb] = await Promise.all([
    pagarPedido(a.id, { pasarela: "simulada", aprobar: true }),
    pagarPedido(b.id, { pasarela: "simulada", aprobar: true }),
  ]);
  ver(["ok" in ra, "ok" in rb].filter(Boolean).length === 1, "solo uno de los dos pagos pasa");
  const [tras] = await db.select().from(productos).where(eq(productos.id, conStock.id));
  ver(tras.stock === 0 && tras.estado === "agotado", "stock 0 y producto agotado");

  console.log("— lista de espera");
  await db.insert(listaEspera).values({ productoId: conStock.id, correo: "espera@example.com", token: nuevoToken() });
  const pagado = "ok" in ra ? a : b;
  ver(!(await cambiarEstado(pagado.id, "cancelado")).error, "cancelar la compra pagada");
  const [repuesto] = await db.select().from(productos).where(eq(productos.id, conStock.id));
  ver(repuesto.stock === stock0 && repuesto.estado === "en_stock", "el stock vuelve y el producto pasa a en stock");
  const [l] = await db.select().from(listaEspera).where(eq(listaEspera.correo, "espera@example.com"));
  ver(l.avisadoEn != null, "la lista de espera recibió el aviso");
  ver((await avisarListaEspera(conStock.id)) === 0, "no se avisa dos veces");

  await db.delete(pedidos).where(like(pedidos.correo, "%@example.com"));
  await db.delete(listaEspera).where(like(listaEspera.correo, "%@example.com"));
  console.log(fallas ? `\n${fallas} FALLAS` : "\nTodo OK (datos de prueba borrados)");
  process.exit(fallas ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
