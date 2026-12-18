import { readFile } from "node:fs/promises";
import path from "node:path";
import { hoyLima } from "../lib/etiquetas";
import { db } from "./index";
import { fabricantes, franquicias, imagenes, productos, type Escala, type Estado } from "./schema";

type Semilla = {
  franquicias: { nombre: string; slug: string }[];
  fabricantes: { nombre: string; slug: string }[];
  productos: {
    slug: string;
    nombre: string;
    franquicia: string; // slug
    fabricante: string; // slug
    escala: Escala;
    altoCm?: number;
    material?: string;
    edicionLimitada?: number;
    descripcion: string;
    precio: number; // soles
    estado: Estado;
    stock?: number;
    destacado?: boolean;
    adelanto?: number; // soles
    reservaEnDias?: number; // la fecha de cierre se calcula al cargar, para que no caduque
    llegadaEstimada?: string;
  }[];
};

/** Fecha "AAAA-MM-DD" dentro de N días, contando desde hoy en Lima (no en UTC). */
function fechaDentroDe(dias: number) {
  const d = new Date(`${hoyLima()}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export async function cargarSemilla(): Promise<number> {
  const archivo = path.join(process.cwd(), "semilla", "productos.json");
  const datos = JSON.parse(await readFile(archivo, "utf8")) as Semilla;

  return db.transaction(async (tx) => {
    const fr = await tx.insert(franquicias).values(datos.franquicias).returning();
    const fa = await tx.insert(fabricantes).values(datos.fabricantes).returning();
    const idFr = new Map(fr.map((f) => [f.slug, f.id]));
    const idFa = new Map(fa.map((f) => [f.slug, f.id]));

    for (const p of datos.productos) {
      const franquiciaId = idFr.get(p.franquicia);
      const fabricanteId = idFa.get(p.fabricante);
      if (!franquiciaId || !fabricanteId) throw new Error(`Semilla: ${p.slug} tiene franquicia o fabricante desconocido`);
      const [nuevo] = await tx
        .insert(productos)
        .values({
          slug: p.slug,
          nombre: p.nombre,
          franquiciaId,
          fabricanteId,
          escala: p.escala,
          altoCm: p.altoCm ?? null,
          material: p.material ?? null,
          edicionLimitada: p.edicionLimitada ?? null,
          descripcion: p.descripcion,
          precioCentimos: Math.round(p.precio * 100),
          estado: p.estado,
          stock: p.stock ?? 0,
          destacado: p.destacado ?? false,
          adelantoCentimos: p.adelanto != null ? Math.round(p.adelanto * 100) : null,
          reservaHasta: p.reservaEnDias != null ? fechaDentroDe(p.reservaEnDias) : null,
          llegadaEstimada: p.llegadaEstimada ?? null,
        })
        .returning({ id: productos.id });
      await tx.insert(imagenes).values(
        [1, 2, 3].map((vista) => ({
          productoId: nuevo.id,
          ruta: `/arte/${p.slug}/${vista}.svg`,
          alt: `${p.nombre}: ${["vista frontal", "vista lateral", "detalle"][vista - 1]} (ilustración de demostración)`,
          orden: vista,
        })),
      );
    }
    return datos.productos.length;
  });
}
