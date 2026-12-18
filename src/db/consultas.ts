import { and, asc, count, desc, eq, gte, ilike, inArray, ne, sql, type SQL } from "drizzle-orm";
import type { Filtros } from "@/lib/filtros";
import { hoyLima } from "@/lib/etiquetas";
import { db } from "./index";
import { fabricantes, franquicias, imagenes, productos } from "./schema";

export const POR_PAGINA = 12;

const camposTarjeta = {
  id: productos.id,
  slug: productos.slug,
  nombre: productos.nombre,
  escala: productos.escala,
  estado: productos.estado,
  stock: productos.stock,
  precioCentimos: productos.precioCentimos,
  adelantoCentimos: productos.adelantoCentimos,
  reservaHasta: productos.reservaHasta,
  edicionLimitada: productos.edicionLimitada,
  llegadaEstimada: productos.llegadaEstimada,
  altoCm: productos.altoCm,
  descripcion: productos.descripcion,
  franquicia: franquicias.nombre,
  franquiciaSlug: franquicias.slug,
};

/** Agrega la primera imagen (por orden) a cada producto. */
async function conImagenes<T extends { id: number }>(filas: T[]) {
  const ids = filas.map((f) => f.id);
  const imgs = ids.length
    ? await db
        .select({ productoId: imagenes.productoId, ruta: imagenes.ruta, alt: imagenes.alt })
        .from(imagenes)
        .where(inArray(imagenes.productoId, ids))
        .orderBy(asc(imagenes.orden), asc(imagenes.id))
    : [];
  const primera = new Map<number, { ruta: string; alt: string }>();
  for (const i of imgs) if (!primera.has(i.productoId)) primera.set(i.productoId, i);
  return filas.map((f) => ({ ...f, imagen: primera.get(f.id) ?? null }));
}

const visibles = ne(productos.estado, "borrador");

/** % y _ son comodines en LIKE: se escapan para buscar el texto tal cual. */
const escaparLike = (t: string) => t.replace(/[\\%_]/g, (c) => `\\${c}`);

export async function buscarCatalogo(f: Filtros) {
  const condiciones: SQL[] = [visibles];
  if (f.q) condiciones.push(ilike(productos.nombre, `%${escaparLike(f.q)}%`));
  if (f.franquicias.length) condiciones.push(inArray(franquicias.slug, f.franquicias));
  if (f.escalas.length) condiciones.push(inArray(productos.escala, f.escalas));
  if (f.estado) condiciones.push(eq(productos.estado, f.estado));
  if (f.min != null) condiciones.push(gte(productos.precioCentimos, f.min * 100));
  if (f.max != null) condiciones.push(sql`${productos.precioCentimos} <= ${f.max * 100}`);
  const donde = and(...condiciones);

  const orden =
    f.orden === "precio_asc"
      ? [asc(productos.precioCentimos)]
      : f.orden === "precio_desc"
        ? [desc(productos.precioCentimos)]
        : f.orden === "nuevos"
          ? [desc(productos.creadoEn), desc(productos.id)]
          : [desc(productos.destacado), sql`${productos.estado} = 'agotado'`, desc(productos.creadoEn), desc(productos.id)];

  const [{ total }] = await db
    .select({ total: count() })
    .from(productos)
    .innerJoin(franquicias, eq(productos.franquiciaId, franquicias.id))
    .where(donde);

  const filas = await db
    .select(camposTarjeta)
    .from(productos)
    .innerJoin(franquicias, eq(productos.franquiciaId, franquicias.id))
    .where(donde)
    .orderBy(...orden)
    .limit(POR_PAGINA)
    .offset((f.pagina - 1) * POR_PAGINA);

  return { items: await conImagenes(filas), total };
}

export type Tarjeta = Awaited<ReturnType<typeof destacados>>[number];

export async function destacados(limite = 8) {
  const filas = await db
    .select(camposTarjeta)
    .from(productos)
    .innerJoin(franquicias, eq(productos.franquiciaId, franquicias.id))
    .where(and(visibles, eq(productos.destacado, true)))
    .orderBy(sql`${productos.estado} = 'agotado'`, desc(productos.creadoEn))
    .limit(limite);
  return conImagenes(filas);
}

/** Preventas con la reserva todavía abierta, las que cierran antes primero. */
export async function preventasPorCerrar(limite = 4) {
  const filas = await db
    .select(camposTarjeta)
    .from(productos)
    .innerJoin(franquicias, eq(productos.franquiciaId, franquicias.id))
    .where(and(eq(productos.estado, "preventa"), gte(productos.reservaHasta, hoyLima())))
    .orderBy(asc(productos.reservaHasta))
    .limit(limite);
  return conImagenes(filas);
}

export async function relacionados(productoId: number, franquiciaId: number, limite = 4) {
  const filas = await db
    .select(camposTarjeta)
    .from(productos)
    .innerJoin(franquicias, eq(productos.franquiciaId, franquicias.id))
    .where(and(visibles, eq(productos.franquiciaId, franquiciaId), ne(productos.id, productoId)))
    .orderBy(sql`${productos.estado} = 'agotado'`, desc(productos.destacado))
    .limit(limite);
  return conImagenes(filas);
}

/** Ficha pública: no muestra borradores. */
export async function productoPorSlug(slug: string) {
  const [p] = await db
    .select({
      producto: productos,
      franquicia: franquicias,
      fabricante: fabricantes,
    })
    .from(productos)
    .innerJoin(franquicias, eq(productos.franquiciaId, franquicias.id))
    .innerJoin(fabricantes, eq(productos.fabricanteId, fabricantes.id))
    .where(and(eq(productos.slug, slug), visibles));
  if (!p) return null;
  const imgs = await db
    .select()
    .from(imagenes)
    .where(eq(imagenes.productoId, p.producto.id))
    .orderBy(asc(imagenes.orden), asc(imagenes.id));
  return { ...p, imagenes: imgs };
}

/** Franquicias con cuántos productos visibles tiene cada una. */
export async function franquiciasConConteo() {
  return db
    .select({ nombre: franquicias.nombre, slug: franquicias.slug, total: count(productos.id) })
    .from(franquicias)
    .leftJoin(productos, and(eq(productos.franquiciaId, franquicias.id), visibles))
    .groupBy(franquicias.id)
    .orderBy(asc(franquicias.nombre));
}

// ------------------------------------------------------------------ admin

export async function listarParaAdmin() {
  const filas = await db
    .select({ ...camposTarjeta, destacado: productos.destacado, actualizadoEn: productos.actualizadoEn })
    .from(productos)
    .innerJoin(franquicias, eq(productos.franquiciaId, franquicias.id))
    .orderBy(desc(productos.actualizadoEn), desc(productos.id));
  return conImagenes(filas);
}

export async function productoPorId(id: number) {
  const [p] = await db.select().from(productos).where(eq(productos.id, id));
  if (!p) return null;
  const imgs = await db
    .select()
    .from(imagenes)
    .where(eq(imagenes.productoId, id))
    .orderBy(asc(imagenes.orden), asc(imagenes.id));
  return { ...p, imagenes: imgs };
}

export async function opcionesFormulario() {
  const [fr, fa] = await Promise.all([
    db.select().from(franquicias).orderBy(asc(franquicias.nombre)),
    db.select().from(fabricantes).orderBy(asc(fabricantes.nombre)),
  ]);
  return { franquicias: fr, fabricantes: fa };
}
