"use server";

import { and, asc, eq, gt, lt, desc, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { fabricantes, franquicias, imagenes, productos } from "@/db/schema";
import {
  adminConfigurado,
  anotarFallo,
  bloqueado,
  cerrarSesionAdmin,
  claveCorrecta,
  exigirAdmin,
  iniciarSesionAdmin,
  ipCliente,
  limpiarFallos,
} from "@/lib/auth";
import { ESCALAS, ESTADOS, type Escala, type Estado } from "@/lib/constantes";
import { aSlug } from "@/lib/etiquetas";
import { borrarFoto, guardarFoto } from "@/lib/media";
import { aCentimos } from "@/lib/precios";
import { ESTADOS_PEDIDO, type EstadoPedido } from "@/lib/constantes";
import { avisarListaEspera, cambiarEstado } from "@/lib/pedidos";

export type EstadoForm = { error?: string; ok?: string };

// ------------------------------------------------------------------ sesión

export async function iniciarSesion(_prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  if (!adminConfigurado()) return { error: "El admin no está configurado: corre scripts/configurar.sh en el servidor." };
  const ip = await ipCliente();
  if (bloqueado(ip)) return { error: "Demasiados intentos. Espera 15 minutos." };
  const usuario = String(form.get("usuario") ?? "");
  const clave = String(form.get("clave") ?? "");
  if (!claveCorrecta(usuario, clave)) {
    anotarFallo(ip);
    return { error: "Usuario o contraseña incorrectos." };
  }
  limpiarFallos(ip);
  await iniciarSesionAdmin();
  redirect("/admin");
}

export async function cerrarSesion() {
  await cerrarSesionAdmin();
  redirect("/admin/login");
}

// ------------------------------------------------------------------ productos

const texto = (f: FormData, k: string, maxLen = 200) => String(f.get(k) ?? "").trim().slice(0, maxLen);
const entero = (f: FormData, k: string): number | null | "mal" => {
  const t = texto(f, k);
  if (!t) return null;
  return /^\d{1,7}$/.test(t) ? Number(t) : "mal";
};

function codigoError(e: unknown): string | undefined {
  const x = e as { code?: string; cause?: { code?: string } };
  return x?.code ?? x?.cause?.code;
}

/** Crea la franquicia o el fabricante si se escribió uno nuevo; si no, usa el elegido en la lista. */
async function idCatalogo(tabla: typeof franquicias | typeof fabricantes, elegido: string, nuevo: string) {
  if (nuevo) {
    const slug = aSlug(nuevo);
    if (!slug) return null;
    const [existe] = await db.select({ id: tabla.id }).from(tabla).where(eq(tabla.slug, slug));
    if (existe) return existe.id;
    const [creado] = await db.insert(tabla).values({ nombre: nuevo, slug }).returning({ id: tabla.id });
    return creado.id;
  }
  const id = Number(elegido);
  if (!Number.isInteger(id)) return null;
  const [existe] = await db.select({ id: tabla.id }).from(tabla).where(eq(tabla.id, id));
  return existe?.id ?? null;
}

export async function guardarProducto(_prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirAdmin();
  const id = Number(form.get("id") ?? 0) || null;

  const nombre = texto(form, "nombre", 120);
  if (nombre.length < 3) return { error: "El nombre debe tener al menos 3 caracteres." };
  const slug = aSlug(texto(form, "slug", 80) || nombre);
  if (!slug) return { error: "El slug no es válido." };

  const escala = texto(form, "escala") as Escala;
  if (!ESCALAS.includes(escala)) return { error: "Elige una escala." };
  const estado = texto(form, "estado") as Estado;
  if (!ESTADOS.includes(estado)) return { error: "Elige un estado." };

  const precio = aCentimos(texto(form, "precio"));
  if (!precio || precio <= 0) return { error: "El precio no es válido (ej. 1290 o 1290.50)." };

  const stock = entero(form, "stock");
  const altoCm = entero(form, "altoCm");
  const edicion = entero(form, "edicionLimitada");
  if (stock === "mal" || altoCm === "mal" || edicion === "mal")
    return { error: "Stock, alto y edición limitada deben ser números enteros." };
  if (estado === "en_stock" && !stock) return { error: "Un producto en stock necesita al menos 1 unidad." };

  let adelanto: number | null = null;
  let reservaHasta: string | null = null;
  let llegada: string | null = null;
  if (estado === "preventa") {
    adelanto = aCentimos(texto(form, "adelanto"));
    if (!adelanto || adelanto <= 0) return { error: "La preventa necesita un adelanto." };
    if (adelanto >= precio) return { error: "El adelanto tiene que ser menor que el precio." };
    reservaHasta = texto(form, "reservaHasta") || null;
    if (reservaHasta && !/^\d{4}-\d{2}-\d{2}$/.test(reservaHasta)) return { error: "La fecha de cierre no es válida." };
    llegada = texto(form, "llegadaEstimada", 60) || null;
  }

  const franquiciaId = await idCatalogo(franquicias, texto(form, "franquiciaId"), texto(form, "franquiciaNueva", 60));
  if (!franquiciaId) return { error: "Elige una franquicia o escribe una nueva." };
  const fabricanteId = await idCatalogo(fabricantes, texto(form, "fabricanteId"), texto(form, "fabricanteNuevo", 60));
  if (!fabricanteId) return { error: "Elige un fabricante o escribe uno nuevo." };

  const valores = {
    nombre,
    slug,
    franquiciaId,
    fabricanteId,
    escala,
    estado,
    precioCentimos: precio,
    stock: stock ?? 0,
    altoCm,
    edicionLimitada: edicion,
    material: texto(form, "material", 120) || null,
    descripcion: texto(form, "descripcion", 4000),
    destacado: form.get("destacado") === "on",
    adelantoCentimos: adelanto,
    reservaHasta,
    llegadaEstimada: llegada,
    actualizadoEn: new Date(),
  };

  let guardadoId: number;
  const [antes] = id ? await db.select({ estado: productos.estado }).from(productos).where(eq(productos.id, id)) : [];
  try {
    if (id) {
      const r = await db.update(productos).set(valores).where(eq(productos.id, id)).returning({ id: productos.id });
      if (!r.length) return { error: "El producto ya no existe." };
      guardadoId = r[0].id;
    } else {
      const [r] = await db.insert(productos).values(valores).returning({ id: productos.id });
      guardadoId = r.id;
    }
  } catch (e) {
    if (codigoError(e) === "23505") return { error: `Ya existe otro producto con el slug “${slug}”.` };
    if (codigoError(e) === "23514") return { error: "Los datos no cumplen las reglas (revisa precio, stock y adelanto)." };
    throw e;
  }
  // volvió al stock: aviso a la lista de espera (una vez por correo)
  let avisados = 0;
  if (estado === "en_stock" && antes?.estado === "agotado") avisados = await avisarListaEspera(guardadoId);
  redirect(`/admin/productos/${guardadoId}?guardado=1${avisados ? `&avisados=${avisados}` : ""}`);
}

export async function borrarProducto(form: FormData) {
  await exigirAdmin();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id)) return;
  const fotos = await db.select({ ruta: imagenes.ruta }).from(imagenes).where(eq(imagenes.productoId, id));
  await db.delete(productos).where(eq(productos.id, id)); // las filas de imagenes se borran en cascada
  await Promise.all(fotos.map((f) => borrarFoto(f.ruta)));
  redirect("/admin?borrado=1");
}

// ------------------------------------------------------------------ imágenes

export async function subirImagen(_prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  await exigirAdmin();
  const productoId = Number(form.get("productoId"));
  const archivo = form.get("archivo");
  if (!Number.isInteger(productoId) || !(archivo instanceof File)) return { error: "Falta la imagen." };
  const [existe] = await db.select({ id: productos.id }).from(productos).where(eq(productos.id, productoId));
  if (!existe) return { error: "El producto ya no existe." };

  const r = await guardarFoto(archivo);
  if ("error" in r) return { error: r.error };
  const [{ ultimo }] = await db
    .select({ ultimo: max(imagenes.orden) })
    .from(imagenes)
    .where(eq(imagenes.productoId, productoId));
  await db.insert(imagenes).values({
    productoId,
    ruta: r.ruta,
    alt: texto(form, "alt", 160),
    orden: (ultimo ?? 0) + 1,
  });
  revalidatePath(`/admin/productos/${productoId}`);
  return { ok: "Imagen agregada." };
}

export async function borrarImagen(form: FormData) {
  await exigirAdmin();
  const id = Number(form.get("id"));
  const [img] = await db.delete(imagenes).where(eq(imagenes.id, id)).returning();
  if (img) {
    await borrarFoto(img.ruta);
    redirect(`/admin/productos/${img.productoId}`);
  }
}

/** Intercambia el orden con la imagen vecina (dir = "antes" | "despues"). */
export async function moverImagen(form: FormData) {
  await exigirAdmin();
  const id = Number(form.get("id"));
  const antes = form.get("dir") === "antes";
  const [img] = await db.select().from(imagenes).where(eq(imagenes.id, id));
  if (!img) return;
  const [vecina] = await db
    .select()
    .from(imagenes)
    .where(and(eq(imagenes.productoId, img.productoId), antes ? lt(imagenes.orden, img.orden) : gt(imagenes.orden, img.orden)))
    .orderBy(antes ? desc(imagenes.orden) : asc(imagenes.orden))
    .limit(1);
  if (vecina) {
    await db.transaction(async (tx) => {
      await tx.update(imagenes).set({ orden: vecina.orden }).where(eq(imagenes.id, img.id));
      await tx.update(imagenes).set({ orden: img.orden }).where(eq(imagenes.id, vecina.id));
    });
  }
  redirect(`/admin/productos/${img.productoId}`);
}

// ------------------------------------------------------------------ pedidos

export async function cambiarEstadoPedido(form: FormData) {
  await exigirAdmin();
  const id = Number(form.get("id"));
  const nuevo = String(form.get("estado") ?? "") as EstadoPedido;
  if (!Number.isInteger(id) || !ESTADOS_PEDIDO.includes(nuevo)) return;
  const r = await cambiarEstado(id, nuevo);
  redirect(`/admin/pedidos/${id}${r.error ? "?error=1" : "?ok=1"}`);
}
