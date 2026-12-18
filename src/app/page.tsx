import Link from "next/link";
import { buscarCatalogo, destacados, preventasPorCerrar } from "@/db/consultas";
import { Rejilla } from "@/components/TarjetaProducto";
import { diasHasta, NOMBRE_ESCALA } from "@/lib/etiquetas";
import { leerFiltros } from "@/lib/filtros";
import { soles } from "@/lib/precios";
import { fondoProducto } from "@/lib/arte";
import type React from "react";
import { urlImagen } from "@/lib/imagenes";

export const dynamic = "force-dynamic";

function cierre(iso: string | null) {
  if (!iso) return null;
  const d = diasHasta(iso);
  return d <= 0 ? "Cierra hoy" : d === 1 ? "Cierra mañana" : `Cierra en ${d} días`;
}

export default async function Portada() {
  const [preventas, top, recientes] = await Promise.all([
    preventasPorCerrar(5),
    destacados(8),
    buscarCatalogo(leerFiltros({ estado: "en_stock", orden: "nuevos" })),
  ]);
  // la portada abre con una pieza concreta (como las tiendas reales), no con un eslogan
  const [principal, ...siguientes] = preventas.length ? preventas : top;

  return (
    <>
      {principal ? (
        <section className="destacado" aria-labelledby="t-destacado">
          <div className="contenedor destacado-fila">
            <Link href={`/p/${principal.slug}`} className="destacado-img con-fondo" tabIndex={-1} aria-hidden="true"
              style={{ "--fondo-foto": fondoProducto(principal.slug) } as React.CSSProperties}>
              {principal.imagen ? <img src={urlImagen(principal.imagen.ruta)} alt="" width={800} height={1000} /> : null}
            </Link>
            <div className="destacado-texto">
              <div className="sobre">
                <span className={`insignia ${principal.estado}`}>
                  {principal.estado === "preventa" ? "Preventa abierta" : "Destacado"}
                </span>
                {principal.estado === "preventa" && cierre(principal.reservaHasta) ? (
                  <span className="insignia ultimas">{cierre(principal.reservaHasta)}</span>
                ) : null}
              </div>
              <Link href={`/catalogo?franquicia=${principal.franquiciaSlug}`} className="franquicia">
                {principal.franquicia}
              </Link>
              <h1 id="t-destacado">{principal.nombre}</h1>
              <p>{principal.descripcion}</p>
              <dl className="destacado-datos">
                <dt>Escala</dt>
                <dd>{NOMBRE_ESCALA[principal.escala]}</dd>
                <dt>{principal.altoCm ? "Alto" : "Edición"}</dt>
                <dd>{principal.altoCm ? `${principal.altoCm} cm` : principal.edicionLimitada ?? "Regular"}</dd>
                <dt>{principal.estado === "preventa" ? "Reserva con" : "Precio"}</dt>
                <dd>{soles(principal.estado === "preventa" ? principal.adelantoCentimos ?? 0 : principal.precioCentimos)}</dd>
              </dl>
              <div className="destacado-acciones">
                <Link className="boton acento" href={`/p/${principal.slug}`}>
                  {principal.estado === "preventa" ? "Ver plan de reserva" : "Ver pieza"}
                </Link>
                <Link className="boton secundario" href="/catalogo?estado=preventa">
                  Todas las preventas
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {siguientes.length ? (
        <section className="seccion contenedor" aria-labelledby="t-preventas">
          <div className="seccion-titulo">
            <h2 id="t-preventas">Reservas que cierran pronto</h2>
            <Link href="/catalogo?estado=preventa">Ver todas</Link>
          </div>
          <Rejilla items={siguientes} />
        </section>
      ) : null}

      {recientes.items.length ? (
        <section className="seccion contenedor" aria-labelledby="t-stock">
          <div className="seccion-titulo">
            <h2 id="t-stock">Entrega inmediata</h2>
            <Link href="/catalogo?estado=en_stock">Ver {recientes.total} en stock</Link>
          </div>
          <Rejilla items={recientes.items.slice(0, 4)} />
        </section>
      ) : null}

      <div className="franja-color">
      <section className="seccion contenedor" aria-labelledby="t-preventa-como">
        <div className="seccion-titulo">
          <h2 id="t-preventa-como">Así funciona una preventa</h2>
        </div>
        <ol className="pasos">
          <li>
            <h3>Reservas</h3>
            <p>Separas la pieza con un adelanto fijo antes de que el estudio la fabrique.</p>
          </li>
          <li>
            <h3>Producción</h3>
            <p>El estudio la fabrica. Las fechas son estimadas y pueden moverse.</p>
          </li>
          <li>
            <h3>Envío y aduana</h3>
            <p>Te avisamos cuando sale de fábrica y cuando la libera la aduana.</p>
          </li>
          <li>
            <h3>Saldo y entrega</h3>
            <p>Pagas el saldo al llegar a Lima y la recoges o te la enviamos.</p>
          </li>
        </ol>
      </section>
      </div>

      {top.length ? (
        <section className="seccion contenedor" aria-labelledby="t-destacados">
          <div className="seccion-titulo">
            <h2 id="t-destacados">Selección de la casa</h2>
            <Link href="/catalogo">Catálogo completo</Link>
          </div>
          <Rejilla items={top.slice(0, 8)} />
        </section>
      ) : null}
    </>
  );
}
