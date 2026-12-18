import type { Metadata } from "next";
import Link from "next/link";
import { buscarCatalogo, franquiciasConConteo, POR_PAGINA } from "@/db/consultas";
import { Filtros } from "@/components/Filtros";
import { Rejilla } from "@/components/TarjetaProducto";
import { NOMBRE_ESCALA, NOMBRE_ESTADO } from "@/lib/etiquetas";
import { leerFiltros, urlCatalogo, type ParametrosBusqueda } from "@/lib/filtros";

export const metadata: Metadata = { title: "Catálogo" };

export default async function Catalogo({ searchParams }: { searchParams: Promise<ParametrosBusqueda> }) {
  const f = leerFiltros(await searchParams);
  const [{ items, total }, franquicias] = await Promise.all([buscarCatalogo(f), franquiciasConConteo()]);
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const nombreFranquicia = new Map(franquicias.map((x) => [x.slug, x.nombre]));

  // "chips" para quitar cada filtro activo con un clic
  const activos: { texto: string; href: string }[] = [
    ...(f.q ? [{ texto: `“${f.q}”`, href: urlCatalogo(f, { q: "", pagina: 1 }) }] : []),
    ...(f.estado ? [{ texto: NOMBRE_ESTADO[f.estado], href: urlCatalogo(f, { estado: null, pagina: 1 }) }] : []),
    ...f.franquicias.map((s) => ({
      texto: nombreFranquicia.get(s) ?? s,
      href: urlCatalogo(f, { franquicias: f.franquicias.filter((x) => x !== s), pagina: 1 }),
    })),
    ...f.escalas.map((e) => ({
      texto: `Escala ${NOMBRE_ESCALA[e]}`,
      href: urlCatalogo(f, { escalas: f.escalas.filter((x) => x !== e), pagina: 1 }),
    })),
    ...(f.min != null ? [{ texto: `Desde S/ ${f.min}`, href: urlCatalogo(f, { min: null, pagina: 1 }) }] : []),
    ...(f.max != null ? [{ texto: `Hasta S/ ${f.max}`, href: urlCatalogo(f, { max: null, pagina: 1 }) }] : []),
  ];

  const titulo =
    f.franquicias.length === 1
      ? nombreFranquicia.get(f.franquicias[0]) ?? "Catálogo"
      : f.estado === "preventa"
        ? "Preventas"
        : f.estado === "en_stock"
          ? "Entrega inmediata"
          : f.estado === "agotado"
            ? "Agotados"
            : "Catálogo";

  return (
    <>
    <div className="contenedor catalogo-cabeza">
      <h1 id="t-catalogo">{titulo}</h1>
      <div className="resumen-busqueda" aria-live="polite">
        <span>
          {total} {total === 1 ? "pieza" : "piezas"}
        </span>
        {activos.map((a) => (
          <Link key={a.href + a.texto} className="quitar" href={a.href} aria-label={`Quitar filtro ${a.texto}`}>
            {a.texto}
          </Link>
        ))}
      </div>
    </div>
    <div className="contenedor catalogo">
      <aside>
        <div className="filtros-escritorio">
          <Filtros filtros={f} franquicias={franquicias} idPrefijo="fe" />
        </div>
        <details className="filtros-movil">
          <summary>Filtrar y ordenar{activos.length ? ` (${activos.length})` : ""}</summary>
          <Filtros filtros={f} franquicias={franquicias} idPrefijo="fm" />
        </details>
      </aside>

      <section aria-labelledby="t-catalogo">

        {items.length ? (
          <Rejilla items={items} />
        ) : (
          <div className="vacio">
            <p>No hay piezas con esos filtros.</p>
            <Link className="boton secundario" href="/catalogo">
              Ver todo el catálogo
            </Link>
          </div>
        )}

        {paginas > 1 ? (
          <nav className="paginacion" aria-label="Páginas">
            {f.pagina > 1 ? <Link href={urlCatalogo(f, { pagina: f.pagina - 1 })}>← Anterior</Link> : null}
            {Array.from({ length: paginas }, (_, i) => i + 1).map((n) =>
              n === f.pagina ? (
                <span key={n} aria-current="page">
                  {n}
                </span>
              ) : (
                <Link key={n} href={urlCatalogo(f, { pagina: n })}>
                  {n}
                </Link>
              ),
            )}
            {f.pagina < paginas ? <Link href={urlCatalogo(f, { pagina: f.pagina + 1 })}>Siguiente →</Link> : null}
          </nav>
        ) : null}
      </section>
    </div>
    </>
  );
}
