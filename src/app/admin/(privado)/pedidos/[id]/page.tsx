import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { pagos, pedidos } from "@/db/schema";
import { cambiarEstadoPedido } from "@/app/admin/acciones";
import {
  ACCION_ESTADO,
  adelantoPedido,
  NOMBRE_ESTADO_PEDIDO,
  saldoPedido,
  SIGUIENTES,
  totalPedido,
  urlPedido,
} from "@/lib/pedidos";
import { soles } from "@/lib/precios";

export const metadata: Metadata = { title: "Pedido" };

const fecha = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Lima" });

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> };

export default async function AdminPedido({ params, searchParams }: Props) {
  const [{ id }, { ok, error }] = await Promise.all([params, searchParams]);
  const [p] = await db.select().from(pedidos).where(eq(pedidos.id, Number(id) || 0));
  if (!p) notFound();
  const lista = await db.select().from(pagos).where(eq(pagos.pedidoId, p.id)).orderBy(asc(pagos.creadoEn));

  return (
    <>
      <div className="admin-barra">
        <h1>{p.codigo}</h1>
        <span className={`estado-pedido ${p.estado}`}>{NOMBRE_ESTADO_PEDIDO[p.estado]}</span>
        <Link className="chip" href="/admin/pedidos">
          ← Pedidos
        </Link>
      </div>
      {error ? (
        <p className="error" role="alert" style={{ marginBottom: "1rem" }}>
          Ese cambio ya no era posible: recargué el pedido.
        </p>
      ) : ok ? (
        <p className="ok" role="status" style={{ marginBottom: "1rem" }}>
          Estado actualizado. Se le avisó al cliente por correo.
        </p>
      ) : null}

      {SIGUIENTES[p.estado].length ? (
        <div className="pedido-acciones">
          {SIGUIENTES[p.estado].map((e) => (
            <form key={e} action={cambiarEstadoPedido}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="estado" value={e} />
              <button className={`boton chico ${e === "cancelado" ? "peligro" : ""}`} type="submit">
                {ACCION_ESTADO[e]}
              </button>
            </form>
          ))}
        </div>
      ) : null}
      {p.estado === "saldo_pendiente" ? <p className="tenue">Esperando que el cliente pague el saldo desde su enlace.</p> : null}

      <div className="pedido-rejilla">
        <dl className="specs">
          <dt>Pieza</dt>
          <dd>
            <Link href={`/p/${p.productoSlug}`}>{p.productoNombre}</Link> × {p.cantidad}
          </dd>
          <dt>Tipo</dt>
          <dd>{p.tipo === "reserva" ? "Preventa" : "Compra en stock"}</dd>
          <dt>Total</dt>
          <dd>{soles(totalPedido(p))}</dd>
          {p.tipo === "reserva" ? (
            <>
              <dt>Adelanto</dt>
              <dd>{soles(adelantoPedido(p))}</dd>
              <dt>Saldo</dt>
              <dd>{soles(saldoPedido(p))}</dd>
            </>
          ) : null}
          <dt>Cliente</dt>
          <dd>{p.nombre}</dd>
          <dt>Correo</dt>
          <dd>
            <a href={`mailto:${p.correo}`}>{p.correo}</a>
          </dd>
          <dt>Celular</dt>
          <dd>{p.celular}</dd>
          <dt>Creado</dt>
          <dd>{fecha.format(p.creadoEn)}</dd>
          <dt>Enlace del cliente</dt>
          <dd>
            <a href={urlPedido(p)} target="_blank" rel="noopener noreferrer">
              abrir
            </a>
          </dd>
        </dl>
        <section>
          <h2 className="pedido-sub">Pagos</h2>
          {lista.length ? (
            <ul className="pagos-lista">
              {lista.map((x) => (
                <li key={x.id} className={x.aprobado ? "aprobado" : "rechazado"}>
                  <span>
                    {x.concepto} · {soles(x.montoCentimos)} · {x.aprobado ? "aprobado" : "rechazado"}
                  </span>
                  <small>
                    {x.pasarela}
                    {x.referencia ? ` · ${x.referencia}` : ""} · {x.detalle} · {fecha.format(x.creadoEn)}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="tenue">Sin intentos de pago.</p>
          )}
        </section>
      </div>
    </>
  );
}
