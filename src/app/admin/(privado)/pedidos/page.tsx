import type { Metadata } from "next";
import Link from "next/link";
import { count, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { listaEspera, pedidos, productos } from "@/db/schema";
import { ESTADOS_PEDIDO, type EstadoPedido } from "@/lib/constantes";
import { modoCorreo } from "@/lib/correo";
import { modoPasarela } from "@/lib/pasarela";
import { NOMBRE_ESTADO_PEDIDO, totalPedido } from "@/lib/pedidos";
import { soles } from "@/lib/precios";

export const metadata: Metadata = { title: "Pedidos" };

const fecha = new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" });

export default async function AdminPedidos({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { estado } = await searchParams;
  const filtro = ESTADOS_PEDIDO.includes(estado as EstadoPedido) ? (estado as EstadoPedido) : null;
  const [lista, conteos, espera] = await Promise.all([
    db
      .select()
      .from(pedidos)
      .where(filtro ? eq(pedidos.estado, filtro) : undefined)
      .orderBy(desc(pedidos.creadoEn))
      .limit(200),
    db.select({ estado: pedidos.estado, n: count() }).from(pedidos).groupBy(pedidos.estado),
    db
      .select({ nombre: productos.nombre, id: productos.id, n: count() })
      .from(listaEspera)
      .innerJoin(productos, eq(productos.id, listaEspera.productoId))
      .where(isNull(listaEspera.avisadoEn))
      .groupBy(productos.id, productos.nombre)
      .orderBy(sql`count(*) desc`),
  ]);
  const n = Object.fromEntries(conteos.map((c) => [c.estado, c.n]));
  const total = conteos.reduce((a, c) => a + c.n, 0);

  return (
    <>
      <div className="admin-barra">
        <h1>Pedidos ({total})</h1>
        <small className="tenue">
          Pasarela: {modoPasarela() === "culqi" ? "Culqi (modo prueba)" : "simulada"} · Correos:{" "}
          {modoCorreo() === "resend" ? "Resend" : "buzón de pruebas (Mailpit, puerto 8025)"}
        </small>
      </div>
      <nav className="chips" aria-label="Filtrar por estado" style={{ marginBottom: "1rem" }}>
        <Link className="chip" href="/admin/pedidos" aria-current={!filtro ? "page" : undefined}>
          Todos<span>{total}</span>
        </Link>
        {ESTADOS_PEDIDO.filter((e) => n[e]).map((e) => (
          <Link key={e} className="chip" href={`/admin/pedidos?estado=${e}`} aria-current={filtro === e ? "page" : undefined}>
            {NOMBRE_ESTADO_PEDIDO[e]}
            <span>{n[e]}</span>
          </Link>
        ))}
      </nav>
      {lista.length ? (
        <div style={{ overflowX: "auto" }}>
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Código</th>
                <th scope="col">Pieza</th>
                <th scope="col" className="opcional">
                  Cliente
                </th>
                <th scope="col">Estado</th>
                <th scope="col" className="num">
                  Total
                </th>
                <th scope="col" className="opcional">
                  Fecha
                </th>
              </tr>
            </thead>
            <tbody>
              {lista.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/admin/pedidos/${p.id}`}>{p.codigo}</Link>
                  </td>
                  <td>
                    {p.productoNombre}
                    {p.cantidad > 1 ? ` × ${p.cantidad}` : ""}
                    {p.tipo === "reserva" ? <small className="tenue"> · preventa</small> : null}
                  </td>
                  <td className="opcional">{p.nombre}</td>
                  <td>
                    <span className={`estado-pedido ${p.estado}`}>{NOMBRE_ESTADO_PEDIDO[p.estado]}</span>
                  </td>
                  <td className="num">{soles(totalPedido(p))}</td>
                  <td className="opcional">{fecha.format(p.creadoEn)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="tenue">No hay pedidos {filtro ? "en este estado" : "todavía"}.</p>
      )}

      <h2 className="pedido-sub" style={{ marginTop: "2.5rem" }}>
        Lista de espera (sin avisar)
      </h2>
      {espera.length ? (
        <ul className="espera-lista">
          {espera.map((e) => (
            <li key={e.id}>
              <Link href={`/admin/productos/${e.id}`}>{e.nombre}</Link> · {e.n} {e.n === 1 ? "persona" : "personas"}
            </li>
          ))}
        </ul>
      ) : (
        <p className="tenue">Nadie espera ninguna pieza. Al pasar un producto de “agotado” a “en stock” se les avisa solo.</p>
      )}
    </>
  );
}
