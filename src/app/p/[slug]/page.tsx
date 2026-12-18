import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { productoPorSlug, relacionados } from "@/db/consultas";
import { Galeria } from "@/components/Galeria";
import { Rejilla } from "@/components/TarjetaProducto";
import { diasHasta, fechaLarga, NOMBRE_ESCALA, NOMBRE_ESTADO } from "@/lib/etiquetas";
import { saldoCentimos, soles } from "@/lib/precios";
import { enlaceWhatsApp } from "@/lib/whatsapp";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const d = await productoPorSlug(slug);
  if (!d) return { title: "No encontrado" };
  return { title: d.producto.nombre, description: d.producto.descripcion.slice(0, 160) };
}

function textoCierre(iso: string) {
  const dias = diasHasta(iso);
  if (dias < 0) return { cerrada: true, texto: `La reserva cerró el ${fechaLarga(iso)}.` };
  if (dias === 0) return { cerrada: false, texto: "La reserva cierra hoy." };
  if (dias === 1) return { cerrada: false, texto: "La reserva cierra mañana." };
  return { cerrada: false, texto: `Reserva abierta hasta el ${fechaLarga(iso)} (faltan ${dias} días).` };
}

export default async function Ficha({ params }: Props) {
  const { slug } = await params;
  const d = await productoPorSlug(slug);
  if (!d) notFound();
  const { producto: p, franquicia, fabricante } = d;
  const otros = await relacionados(p.id, p.franquiciaId);
  const wa = enlaceWhatsApp(p);
  const cierre = p.estado === "preventa" && p.reservaHasta ? textoCierre(p.reservaHasta) : null;
  const preventaCerrada = cierre?.cerrada ?? false;

  const textoBoton =
    p.estado === "preventa"
      ? preventaCerrada
        ? "Preguntar por disponibilidad"
        : `Reservar con ${soles(p.adelantoCentimos ?? 0)} por WhatsApp`
      : p.estado === "agotado"
        ? "Avisarme si se repone"
        : "Pedir por WhatsApp";

  return (
    <div className="contenedor">
      <nav className="migas" aria-label="Ruta">
        <Link href="/catalogo">Catálogo</Link> / <Link href={`/catalogo?franquicia=${franquicia.slug}`}>{franquicia.nombre}</Link>{" "}
        / <span aria-current="page">{p.nombre}</span>
      </nav>

      <article className="ficha">
        <Galeria imagenes={d.imagenes} nombre={p.nombre} />

        <div className="ficha-info">
          <Link className="ficha-franquicia" href={`/catalogo?franquicia=${franquicia.slug}`}>
            {franquicia.nombre}
          </Link>
          <h1>{p.nombre}</h1>
          <span className={`ficha-estado ${p.estado}`}>
            ● {NOMBRE_ESTADO[p.estado]}
            {p.estado === "en_stock" ? ` · ${p.stock === 1 ? "queda 1 unidad" : `${p.stock} unidades`}` : ""}
          </span>
          <p className="ficha-precio">{soles(p.precioCentimos)}</p>

          {p.estado === "preventa" ? (
            <section className="preventa-caja" aria-labelledby="t-preventa">
              <h2 id="t-preventa">Preventa: reserva hoy, paga el resto a la llegada</h2>
              <dl className="preventa-montos">
                <div>
                  <dt>Adelanto para reservar</dt>
                  <dd>{soles(p.adelantoCentimos ?? 0)}</dd>
                </div>
                <div>
                  <dt>Saldo a la llegada</dt>
                  <dd>{soles(saldoCentimos(p))}</dd>
                </div>
              </dl>
              {cierre ? <p className={cierre.cerrada ? "cerrada" : undefined}>{cierre.texto}</p> : null}
              {p.llegadaEstimada ? <p>Llegada estimada a Lima: {p.llegadaEstimada}. Las fechas dependen del fabricante.</p> : null}
            </section>
          ) : null}

          <div className="ficha-acciones">
            {wa ? (
              <a className="boton whatsapp" href={wa} target="_blank" rel="noopener noreferrer">
                {textoBoton}
              </a>
            ) : (
              <span className="boton whatsapp" aria-disabled="true">
                {textoBoton}
              </span>
            )}
            <small>
              {wa
                ? "Se abre WhatsApp con un mensaje ya escrito con la pieza y los montos. Es una demo: no se cobra nada."
                : "El número de WhatsApp todavía no está configurado en esta demo."}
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
          </dl>
        </div>
      </article>

      {otros.length ? (
        <section className="seccion" aria-labelledby="t-relacionados">
          <div className="seccion-titulo">
            <h2 id="t-relacionados">Más de {franquicia.nombre}</h2>
          </div>
          <Rejilla items={otros} />
        </section>
      ) : null}
    </div>
  );
}
