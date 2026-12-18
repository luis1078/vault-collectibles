import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { productoPorSlug, relacionados } from "@/db/consultas";
import { Galeria } from "@/components/Galeria";
import { Insignia, Rejilla } from "@/components/TarjetaProducto";
import { diasHasta, fechaLarga, NOMBRE_ESCALA, sku } from "@/lib/etiquetas";
import { saldoCentimos, soles } from "@/lib/precios";
import { enlaceWhatsApp } from "@/lib/whatsapp";
import { fondoProducto } from "@/lib/arte";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const d = await productoPorSlug(slug);
  if (!d) return { title: "No encontrado" };
  return { title: d.producto.nombre, description: d.producto.descripcion.slice(0, 160) };
}

const ETAPAS = ["Reserva", "Producción", "Envío", "Aduana", "Entrega"];

function textoCierre(iso: string) {
  const dias = diasHasta(iso);
  if (dias < 0) return { cerrada: true, corto: "Reserva cerrada", largo: `La reserva cerró el ${fechaLarga(iso)}.` };
  const corto = dias === 0 ? "Cierra hoy" : dias === 1 ? "Cierra mañana" : `Cierra en ${dias} días`;
  return { cerrada: false, corto, largo: `Reservas hasta el ${fechaLarga(iso)}.` };
}

export default async function Ficha({ params }: Props) {
  const { slug } = await params;
  const d = await productoPorSlug(slug);
  if (!d) notFound();
  const { producto: p, franquicia, fabricante } = d;
  const otros = await relacionados(p.id, p.franquiciaId);
  const wa = enlaceWhatsApp(p);
  const cierre = p.estado === "preventa" && p.reservaHasta ? textoCierre(p.reservaHasta) : null;
  const cerrada = cierre?.cerrada ?? false;

  const textoBoton =
    p.estado === "preventa"
      ? cerrada
        ? "Consultar disponibilidad"
        : `Reservar con ${soles(p.adelantoCentimos ?? 0)}`
      : p.estado === "agotado"
        ? "Avisarme si se repone"
        : "Comprar por WhatsApp";

  return (
    <div className="contenedor">
      <nav className="migas" aria-label="Ruta">
        <Link href="/catalogo">Catálogo</Link> / <Link href={`/catalogo?franquicia=${franquicia.slug}`}>{franquicia.nombre}</Link>{" "}
        / <span aria-current="page">{p.nombre}</span>
      </nav>

      <article className="ficha">
        <Galeria imagenes={d.imagenes} nombre={p.nombre} nota={d.imagenes.some((i) => i.ruta.startsWith("/arte/"))} fondo={fondoProducto(p.slug)} />

        <div className="ficha-info">
          <div className="ficha-sobre">
            <Insignia estado={p.estado} stock={p.stock} />
            {p.edicionLimitada ? <span className="insignia edicion">Edición de {p.edicionLimitada}</span> : null}
            <Link className="ficha-franquicia" href={`/catalogo?franquicia=${franquicia.slug}`}>
              {franquicia.nombre}
            </Link>
          </div>
          <h1>{p.nombre}</h1>
          <p className="ficha-sku">
            {sku(p.id)} · {fabricante.nombre}
          </p>
          <p className="ficha-precio">{soles(p.precioCentimos)}</p>
          {p.estado === "en_stock" ? (
            <p className={`ficha-stock ${p.stock <= 3 ? "pocas" : "en_stock"}`}>
              {p.stock === 1 ? "Queda 1 unidad en Lima" : `${p.stock} unidades en Lima`} · entrega inmediata
            </p>
          ) : p.estado === "agotado" ? (
            <p className="ficha-stock agotado">Agotado. Te avisamos si vuelve.</p>
          ) : null}

          {p.estado === "preventa" ? (
            <section className="plan" aria-labelledby="t-plan">
              <div className={`plan-cabeza${cerrada ? " cerrada" : ""}`}>
                <span id="t-plan">Plan de preventa</span>
                {cierre ? <span>{cierre.corto}</span> : null}
              </div>
              <dl className="plan-pagos">
                <div>
                  <dt>Hoy · Reserva</dt>
                  <dd>
                    {soles(p.adelantoCentimos ?? 0)}
                    <small>Adelanto para separar tu pieza</small>
                  </dd>
                </div>
                <div>
                  <dt>Al llegar · Saldo</dt>
                  <dd>
                    {soles(saldoCentimos(p))}
                    <small>{p.llegadaEstimada ? `Llegada estimada: ${p.llegadaEstimada}` : "Cuando llegue a Lima"}</small>
                  </dd>
                </div>
              </dl>
              <ol className="etapas" aria-label="Etapas de la preventa">
                {ETAPAS.map((e, i) => (
                  <li key={e} className={i === 0 && !cerrada ? "hecha" : undefined}>
                    {e}
                  </li>
                ))}
              </ol>
              {cierre ? (
                <p className="plan-nota">
                  {cierre.largo} Las fechas de producción y llegada dependen del fabricante.
                </p>
              ) : null}
            </section>
          ) : null}

          <div className="ficha-acciones">
            {wa ? (
              <a className="boton acento" href={wa} target="_blank" rel="noopener noreferrer">
                {textoBoton}
              </a>
            ) : (
              <span className="boton acento" aria-disabled="true">
                {textoBoton}
              </span>
            )}
            <small>
              {wa
                ? "Te abre WhatsApp con el pedido ya escrito (pieza y montos). Es una demo: no se cobra nada."
                : "El WhatsApp de la tienda todavía no está configurado."}
            </small>
          </div>

          <p className="ficha-descripcion">{p.descripcion}</p>

          <dl className="specs">
            <dt>Escala</dt>
            <dd>{NOMBRE_ESCALA[p.escala]}</dd>
            {p.altoCm ? (
              <>
                <dt>Alto</dt>
                <dd>{p.altoCm} cm</dd>
              </>
            ) : null}
            {p.material ? (
              <>
                <dt>Material</dt>
                <dd>{p.material}</dd>
              </>
            ) : null}
            <dt>Edición</dt>
            <dd>{p.edicionLimitada ? `Limitada a ${p.edicionLimitada} unidades` : "Regular"}</dd>
            <dt>Fabricante</dt>
            <dd>{fabricante.nombre}</dd>
            <dt>Código</dt>
            <dd>{sku(p.id)}</dd>
          </dl>
        </div>
      </article>

      {otros.length ? (
        <section className="seccion" aria-labelledby="t-relacionados">
          <div className="seccion-titulo">
            <h2 id="t-relacionados">Más de {franquicia.nombre}</h2>
            <Link href={`/catalogo?franquicia=${franquicia.slug}`}>Ver todo</Link>
          </div>
          <Rejilla items={otros} />
        </section>
      ) : null}
    </div>
  );
}
