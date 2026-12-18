import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { pagos, type Pedido } from "@/db/schema";
import { Pago } from "@/components/tienda/Pago";
import { llavePublicaCulqi, modoPasarela } from "@/lib/pasarela";
import {
  adelantoPedido,
  cobroPendiente,
  NOMBRE_ESTADO_PEDIDO,
  pedidoConToken,
  saldoPedido,
  totalPedido,
} from "@/lib/pedidos";
import { soles } from "@/lib/precios";

export const metadata: Metadata = { title: "Tu pedido", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ codigo: string }>; searchParams: Promise<{ t?: string }> };

const PASOS_COMPRA = ["Pago", "Enviado", "Entregado"];
const PASOS_RESERVA = ["Adelanto", "Producción", "Llegó a Lima", "Saldo", "Enviado", "Entregado"];
const HECHOS: Record<string, number> = {
  pendiente_pago: 0,
  adelanto_pagado: 1,
  en_produccion: 2,
  saldo_pendiente: 3,
  pagado: 4,
  enviado: 5,
  entregado: 6,
};

function pasosHechos(p: Pedido): number {
  const n = HECHOS[p.estado] ?? 0;
  if (p.tipo === "reserva") return n;
  return n === 0 ? 0 : n - 3; // compra: pagado=1, enviado=2, entregado=3
}

const CONCEPTO = { total: "Total a pagar", adelanto: "Adelanto de la reserva", saldo: "Saldo pendiente" } as const;
const fechaHora = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Lima" });

export default async function VerPedido({ params, searchParams }: Props) {
  const [{ codigo }, { t }] = await Promise.all([params, searchParams]);
  const p = await pedidoConToken(codigo, t ?? "");
  if (!p) notFound();
  const lista = await db.select().from(pagos).where(eq(pagos.pedidoId, p.id)).orderBy(asc(pagos.creadoEn));
  const cobro = cobroPendiente(p);
  const pasos = p.tipo === "reserva" ? PASOS_RESERVA : PASOS_COMPRA;
  const hechos = p.estado === "cancelado" ? -1 : pasosHechos(p);

  return (
    <div className="contenedor pedido">
      <p className="pedido-codigo">Pedido {p.codigo}</p>
      <h1>{p.estado === "cancelado" ? "Pedido cancelado" : NOMBRE_ESTADO_PEDIDO[p.estado]}</h1>
      <p className="pedido-guardar">
        Guarda este enlace: es la única forma de ver tu pedido{cobro ? "" : " (también te lo mandamos por correo)"}.
      </p>

      {p.estado !== "cancelado" ? (
        <ol className="etapas pedido-etapas" style={{ gridTemplateColumns: `repeat(${pasos.length}, minmax(0, 1fr))` }} aria-label="Etapas del pedido">
          {pasos.map((e, i) => (
            <li key={e} className={i < hechos ? "hecha" : undefined} aria-current={i === hechos ? "step" : undefined}>
              {e}
            </li>
          ))}
        </ol>
      ) : null}

      <div className="pedido-rejilla">
        <div>
          {cobro ? (
            <Pago
              codigo={p.codigo}
              token={p.token}
              monto={cobro.monto}
              concepto={CONCEPTO[cobro.concepto]}
              modo={modoPasarela()}
              llavePublica={llavePublicaCulqi()}
            />
          ) : null}

          <dl className="specs pedido-datos">
            <dt>Pieza</dt>
            <dd>
              <Link href={`/p/${p.productoSlug}`}>{p.productoNombre}</Link>
              {p.cantidad > 1 ? ` × ${p.cantidad}` : ""}
            </dd>
            <dt>Tipo</dt>
            <dd>{p.tipo === "reserva" ? `Preventa${p.llegadaEstimada ? ` · llegada estimada ${p.llegadaEstimada}` : ""}` : "Entrega inmediata"}</dd>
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
            <dt>A nombre de</dt>
            <dd>{p.nombre}</dd>
            <dt>Creado</dt>
            <dd>{fechaHora.format(p.creadoEn)}</dd>
          </dl>
        </div>

        <section aria-labelledby="t-pagos">
          <h2 id="t-pagos" className="pedido-sub">
            Pagos
          </h2>
          {lista.length ? (
            <ul className="pagos-lista">
              {lista.map((x) => (
                <li key={x.id} className={x.aprobado ? "aprobado" : "rechazado"}>
                  <span>
                    {CONCEPTO[x.concepto].replace(" a pagar", "").replace(" pendiente", "")} · {soles(x.montoCentimos)}
                  </span>
                  <small>
                    {x.aprobado ? "Aprobado" : `Rechazado: ${x.detalle}`} · {fechaHora.format(x.creadoEn)}
                    {x.pasarela === "simulada" ? " · simulado" : " · Culqi (prueba)"}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="tenue">Todavía no hay pagos.</p>
          )}
        </section>
      </div>
    </div>
  );
}
