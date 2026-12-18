import { ESCALAS, type Escala } from "@/lib/constantes";

export const ORDENES = {
  destacados: "Destacados",
  precio_asc: "Precio: menor a mayor",
  precio_desc: "Precio: mayor a menor",
  nuevos: "Más recientes",
} as const;
export type Orden = keyof typeof ORDENES;

export const ESTADOS_PUBLICOS = ["en_stock", "preventa", "agotado"] as const;
export type EstadoPublico = (typeof ESTADOS_PUBLICOS)[number];

export type Filtros = {
  q: string;
  franquicias: string[]; // slugs
  escalas: Escala[];
  estado: EstadoPublico | null;
  min: number | null; // soles
  max: number | null;
  orden: Orden;
  pagina: number;
};

export type ParametrosBusqueda = Record<string, string | string[] | undefined>;

const lista = (v: string | string[] | undefined) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const uno = (v: string | string[] | undefined) => lista(v)[0] ?? "";
const numero = (v: string | string[] | undefined) => {
  const n = Number(uno(v));
  return uno(v) !== "" && Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
};

export function leerFiltros(sp: ParametrosBusqueda): Filtros {
  const estado = uno(sp.estado);
  const orden = uno(sp.orden);
  return {
    q: uno(sp.q).trim().slice(0, 80),
    franquicias: lista(sp.franquicia).filter((s) => /^[a-z0-9-]{1,80}$/.test(s)).slice(0, 20),
    escalas: lista(sp.escala).filter((e): e is Escala => (ESCALAS as readonly string[]).includes(e)),
    estado: (ESTADOS_PUBLICOS as readonly string[]).includes(estado) ? (estado as EstadoPublico) : null,
    min: numero(sp.min),
    max: numero(sp.max),
    orden: orden in ORDENES ? (orden as Orden) : "destacados",
    pagina: Math.max(1, numero(sp.pagina) ?? 1),
  };
}

/** Arma la URL del catálogo con los filtros dados (para paginación y "quitar filtro"). */
export function urlCatalogo(f: Filtros, cambios: Partial<Filtros> = {}): string {
  const g = { ...f, ...cambios };
  const p = new URLSearchParams();
  if (g.q) p.set("q", g.q);
  g.franquicias.forEach((s) => p.append("franquicia", s));
  g.escalas.forEach((e) => p.append("escala", e));
  if (g.estado) p.set("estado", g.estado);
  if (g.min != null) p.set("min", String(g.min));
  if (g.max != null) p.set("max", String(g.max));
  if (g.orden !== "destacados") p.set("orden", g.orden);
  if (g.pagina > 1) p.set("pagina", String(g.pagina));
  const qs = p.toString();
  return qs ? `/catalogo?${qs}` : "/catalogo";
}
