// Lógica de pedidos (solo servidor): cobros, cambios de estado, correos y lista de espera.
import { randomBytes, timingSafeEqual } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { listaEspera, pagos, pedidos, productos, type Pedido } from "@/db/schema";
import type { ConceptoPago, EstadoPedido } from "./constantes";
import { enviarCorreo, plantilla } from "./correo";
import { cobrarCulqi, modoPasarela, type Resultado } from "./pasarela";
import { soles } from "./precios";
import { urlBase } from "./whatsapp";

const ALFABETO = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // sin 0/O ni 1/I/L: se dicta por teléfono sin confusiones

export function nuevoCodigo(): string {
  const b = randomBytes(6);
  return "PED-" + Array.from(b, (x) => ALFABETO[x % ALFABETO.length]).join("");
}

export const nuevoToken = () => randomBytes(18).toString("base64url");

export const urlPedido = (p: Pick<Pedido, "codigo" | "token">) => `${urlBase()}/pedido/${p.codigo}?t=${p.token}`;

/** El pedido solo se muestra con su token (el enlace privado del correo). */
export async function pedidoConToken(codigo: string, token: string): Promise<Pedido | null> {
  if (!/^PED-[A-Z0-9]{6}$/.test(codigo) || !token) return null;
  const [p] = await db.select().from(pedidos).where(eq(pedidos.codigo, codigo));
  if (!p) return null;
  const a = Buffer.from(token);
  const b = Buffer.from(p.token);
  return a.length === b.length && timingSafeEqual(a, b) ? p : null;
}

/** Máximo de piezas por pedido: hasta 3 en stock (sin pasar lo que hay), 2 en preventa. */
export const maximoPorPedido = (p: { estado: string; stock: number }) => (p.estado === "en_stock" ? Math.min(p.stock, 3) : 2);

export const totalPedido = (p: Pick<Pedido, "precioUnitCentimos" | "cantidad">) => p.precioUnitCentimos * p.cantidad;
export const adelantoPedido = (p: Pick<Pedido, "adelantoUnitCentimos" | "cantidad">) => (p.adelantoUnitCentimos ?? 0) * p.cantidad;
export const saldoPedido = (p: Pick<Pedido, "precioUnitCentimos" | "adelantoUnitCentimos" | "cantidad">) =>
  totalPedido(p) - adelantoPedido(p);

/** Lo que el cliente tiene que pagar ahora, o null si no debe nada. */
export function cobroPendiente(p: Pedido): { concepto: ConceptoPago; monto: number } | null {
  if (p.estado === "pendiente_pago")
    return p.tipo === "compra" ? { concepto: "total", monto: totalPedido(p) } : { concepto: "adelanto", monto: adelantoPedido(p) };
  if (p.estado === "saldo_pendiente") return { concepto: "saldo", monto: saldoPedido(p) };
  return null;
}

const TRAS_PAGO: Record<ConceptoPago, EstadoPedido> = { total: "pagado", adelanto: "adelanto_pagado", saldo: "pagado" };

class Rechazo extends Error {
  constructor(readonly r: Resultado) {
    super(r.detalle);
  }
}
class SinCambio extends Error {}

export type Entrada = { pasarela: "simulada"; aprobar: boolean } | { pasarela: "culqi"; token: string };

/**
 * Cobra lo pendiente. Todo pasa dentro de una transacción con el pedido bloqueado (FOR UPDATE): dos clics
 * seguidos no cobran dos veces, y en una compra el stock se descuenta en la misma operación (si no alcanza,
 * no se cobra). Si la pasarela rechaza, se deshace el descuento y se anota el intento rechazado.
 */
export async function pagarPedido(id: number, entrada: Entrada): Promise<{ ok: true } | { error: string }> {
  if (entrada.pasarela !== modoPasarela()) return { error: "La pasarela cambió: recarga la página." };
  let cobro: { concepto: ConceptoPago; monto: number } | null = null;
  let pedido: Pedido | null = null;
  try {
    pedido = await db.transaction(async (tx) => {
      const [p] = await tx.select().from(pedidos).where(eq(pedidos.id, id)).for("update");
      cobro = p ? cobroPendiente(p) : null;
      if (!p || !cobro) throw new SinCambio();

      if (cobro.concepto === "total") {
        const quedan = await tx
          .update(productos)
          .set({
            stock: sql`${productos.stock} - ${p.cantidad}`,
            estado: sql`CASE WHEN ${productos.stock} - ${p.cantidad} = 0 THEN 'agotado'::estado_producto ELSE ${productos.estado} END`,
            actualizadoEn: new Date(),
          })
          .where(and(eq(productos.id, p.productoId ?? -1), eq(productos.estado, "en_stock"), sql`${productos.stock} >= ${p.cantidad}`))
          .returning({ id: productos.id });
        if (!quedan.length) throw new Rechazo({ aprobado: false, referencia: null, detalle: "Ya no queda stock suficiente de esta pieza." });
      }

      const r: Resultado =
        entrada.pasarela === "simulada"
          ? entrada.aprobar
            ? { aprobado: true, referencia: null, detalle: "Pago simulado aprobado" }
            : { aprobado: false, referencia: null, detalle: "Pago simulado rechazado (elegiste rechazar)." }
          : await cobrarCulqi({
              token: entrada.token,
              montoCentimos: cobro.monto,
              correo: p.correo,
              descripcion: `${p.codigo} ${p.productoNombre}`,
              pedido: p.codigo,
            });
      if (!r.aprobado) throw new Rechazo(r);

      await tx.insert(pagos).values({
        pedidoId: p.id,
        concepto: cobro.concepto,
        montoCentimos: cobro.monto,
        pasarela: entrada.pasarela,
        referencia: r.referencia,
        aprobado: true,
        detalle: r.detalle,
      });
      const [nuevo] = await tx
        .update(pedidos)
        .set({ estado: TRAS_PAGO[cobro.concepto], actualizadoEn: new Date() })
        .where(eq(pedidos.id, p.id))
        .returning();
      return nuevo;
    });
  } catch (e) {
    if (e instanceof SinCambio) return { error: "Este pedido no tiene pagos pendientes." };
    if (e instanceof Rechazo) {
      const c = cobro as { concepto: ConceptoPago; monto: number } | null;
      if (c)
        await db.insert(pagos).values({
          pedidoId: id,
          concepto: c.concepto,
          montoCentimos: c.monto,
          pasarela: entrada.pasarela,
          referencia: e.r.referencia,
          aprobado: false,
          detalle: e.r.detalle,
        });
      return { error: e.r.detalle };
    }
    throw e;
  }
  await enviarCorreo(correoDeEstado(pedido!, (cobro as { concepto: ConceptoPago } | null)?.concepto));
  return { ok: true };
}

// ------------------------------------------------------------------ estados (admin)

export const NOMBRE_ESTADO_PEDIDO: Record<EstadoPedido, string> = {
  pendiente_pago: "Pendiente de pago",
  adelanto_pagado: "Reserva confirmada",
  en_produccion: "En producción",
  saldo_pendiente: "Llegó · saldo pendiente",
  pagado: "Pagado",
  enviado: "Enviado",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

/** A qué estados puede pasar el admin desde cada uno (los pagos los mueve el cliente al pagar). */
export const SIGUIENTES: Record<EstadoPedido, EstadoPedido[]> = {
  pendiente_pago: ["cancelado"],
  adelanto_pagado: ["en_produccion", "cancelado"],
  en_produccion: ["saldo_pendiente", "cancelado"],
  saldo_pendiente: ["cancelado"],
  pagado: ["enviado", "cancelado"],
  enviado: ["entregado"],
  entregado: [],
  cancelado: [],
};

export const ACCION_ESTADO: Partial<Record<EstadoPedido, string>> = {
  en_produccion: "Pasar a producción",
  saldo_pendiente: "Llegó a Lima (pedir saldo)",
  enviado: "Marcar enviado",
  entregado: "Marcar entregado",
  cancelado: "Cancelar pedido",
};

export async function cambiarEstado(id: number, nuevo: EstadoPedido): Promise<{ error?: string }> {
  let avisarProducto: number | null = null;
  const actualizado = await db.transaction(async (tx) => {
    const [p] = await tx.select().from(pedidos).where(eq(pedidos.id, id)).for("update");
    if (!p || !SIGUIENTES[p.estado].includes(nuevo)) return null;
    // si se cancela una compra ya pagada y no enviada, la pieza vuelve al stock
    if (nuevo === "cancelado" && p.tipo === "compra" && p.estado === "pagado" && p.productoId) {
      const [prod] = await tx
        .update(productos)
        .set({
          stock: sql`${productos.stock} + ${p.cantidad}`,
          estado: sql`CASE WHEN ${productos.estado} = 'agotado' THEN 'en_stock'::estado_producto ELSE ${productos.estado} END`,
          actualizadoEn: new Date(),
        })
        .where(eq(productos.id, p.productoId))
        .returning({ id: productos.id, estado: productos.estado });
      if (prod?.estado === "en_stock") avisarProducto = prod.id;
    }
    const [n] = await tx.update(pedidos).set({ estado: nuevo, actualizadoEn: new Date() }).where(eq(pedidos.id, id)).returning();
    return n;
  });
  if (!actualizado) return { error: "Ese cambio de estado ya no es posible (¿lo cambió alguien más?)." };
  await enviarCorreo(correoDeEstado(actualizado));
  if (avisarProducto) await avisarListaEspera(avisarProducto);
  return {};
}

// ------------------------------------------------------------------ correos

function correoDeEstado(p: Pedido, concepto?: ConceptoPago) {
  const pieza = `${p.cantidad > 1 ? `${p.cantidad} × ` : ""}${p.productoNombre}`;
  const verPedido = { texto: "Ver mi pedido", url: urlPedido(p) };
  const base = { para: p.correo };
  const hola = `Hola, ${p.nombre.split(" ")[0]}:`;
  switch (p.estado) {
    case "adelanto_pagado":
      return plantilla({
        ...base,
        asunto: `Reserva confirmada · ${p.codigo}`,
        parrafos: [
          hola,
          `Tu reserva de ${pieza} está confirmada. Recibimos el adelanto de ${soles(adelantoPedido(p))}.`,
          `El saldo de ${soles(saldoPedido(p))} se paga cuando la pieza llegue a Lima${p.llegadaEstimada ? ` (llegada estimada: ${p.llegadaEstimada})` : ""}. Te escribiremos en cada etapa.`,
        ],
        boton: verPedido,
      });
    case "pagado":
      return plantilla({
        ...base,
        asunto: `${concepto === "saldo" ? "Saldo recibido" : "Pago recibido"} · ${p.codigo}`,
        parrafos:
          concepto === "saldo"
            ? [hola, `Recibimos el saldo de ${soles(saldoPedido(p))}. ${pieza} ya está pagado por completo.`, "Te avisamos apenas salga el envío."]
            : [hola, `Gracias por tu compra. Recibimos ${soles(totalPedido(p))} por ${pieza}.`, "Te avisamos apenas salga el envío."],
        boton: verPedido,
      });
    case "en_produccion":
      return plantilla({
        ...base,
        asunto: `Tu pieza entró a producción · ${p.codigo}`,
        parrafos: [hola, `El fabricante empezó la producción de ${pieza}.`, "No tienes que hacer nada por ahora."],
        boton: verPedido,
      });
    case "saldo_pendiente":
      return plantilla({
        ...base,
        asunto: `¡Tu pieza llegó a Lima! · ${p.codigo}`,
        parrafos: [hola, `${pieza} ya está en Lima.`, `Para enviártela, falta pagar el saldo de ${soles(saldoPedido(p))}.`],
        boton: { texto: "Pagar el saldo", url: urlPedido(p) },
      });
    case "enviado":
      return plantilla({ ...base, asunto: `Tu pedido va en camino · ${p.codigo}`, parrafos: [hola, `${pieza} salió hacia tu dirección.`], boton: verPedido });
    case "entregado":
      return plantilla({ ...base, asunto: `Pedido entregado · ${p.codigo}`, parrafos: [hola, `Entregamos ${pieza}. ¡Que lo disfrutes!`], boton: verPedido });
    default:
      return plantilla({
        ...base,
        asunto: `Pedido cancelado · ${p.codigo}`,
        parrafos: [hola, `Cancelamos tu pedido de ${pieza}.`, "Si tienes dudas, escríbenos respondiendo este correo."],
        boton: verPedido,
      });
  }
}

/** Avisa a la lista de espera de un producto que volvió al stock (cada correo, una sola vez). */
export async function avisarListaEspera(productoId: number): Promise<number> {
  const [prod] = await db
    .select({ nombre: productos.nombre, slug: productos.slug, estado: productos.estado, stock: productos.stock })
    .from(productos)
    .where(eq(productos.id, productoId));
  if (!prod || prod.estado !== "en_stock" || prod.stock < 1) return 0;
  const lista = await db
    .select()
    .from(listaEspera)
    .where(and(eq(listaEspera.productoId, productoId), isNull(listaEspera.avisadoEn)))
    .limit(50);
  let n = 0;
  for (const l of lista) {
    const ok = await enviarCorreo(
      plantilla({
        para: l.correo,
        asunto: `Volvió: ${prod.nombre}`,
        parrafos: [
          `${prod.nombre} volvió al stock (${prod.stock === 1 ? "queda 1 unidad" : `${prod.stock} unidades`}).`,
          "Te escribimos porque pediste que te avisáramos. Este es el único aviso que te mandamos por esta pieza.",
        ],
        boton: { texto: "Ver la pieza", url: `${urlBase()}/p/${prod.slug}` },
        pie: `Para salir de la lista: ${urlBase()}/baja?t=${l.token}`,
      }),
    );
    if (!ok) break; // tope diario o correo caído: los que faltan se avisan la próxima vez
    await db.update(listaEspera).set({ avisadoEn: new Date() }).where(eq(listaEspera.id, l.id));
    n++;
  }
  return n;
}
