"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { listaEspera, pedidos, productos } from "@/db/schema";
import { ipCliente } from "@/lib/auth";
import { diasHasta } from "@/lib/etiquetas";
import { permitir } from "@/lib/limite";
import { maximoPorPedido, nuevoCodigo, nuevoToken, pagarPedido, pedidoConToken } from "@/lib/pedidos";

export type EstadoForm = { error?: string; ok?: string };

const texto = (f: FormData, k: string, max = 120) => String(f.get(k) ?? "").trim().slice(0, max);
const CORREO = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i;

export async function crearPedido(_prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  const ip = await ipCliente();
  const slug = texto(form, "slug", 80);
  const nombre = texto(form, "nombre", 80);
  const correo = texto(form, "correo", 200).toLowerCase();
  const celular = texto(form, "celular", 20).replace(/[^\d+ ]/g, "");
  const cantidad = Number(texto(form, "cantidad", 2));

  if (nombre.length < 3) return { error: "Escribe tu nombre completo." };
  if (!CORREO.test(correo)) return { error: "El correo no parece válido." };
  if (celular.replace(/\D/g, "").length < 9) return { error: "Escribe un celular de al menos 9 dígitos." };
  if (!Number.isInteger(cantidad) || cantidad < 1) return { error: "Elige la cantidad." };
  if (!permitir(`pedido:${ip}`, 6, 60 * 60 * 1000)) return { error: "Hiciste muchos pedidos seguidos. Intenta en una hora." };

  const [p] = await db.select().from(productos).where(eq(productos.slug, slug));
  if (!p || (p.estado !== "en_stock" && p.estado !== "preventa")) return { error: "Esta pieza ya no está disponible." };
  if (p.estado === "preventa" && p.reservaHasta && diasHasta(p.reservaHasta) < 0) return { error: "La reserva de esta pieza ya cerró." };
  if (cantidad > maximoPorPedido(p)) return { error: "No hay tantas unidades disponibles." };

  const token = nuevoToken();
  for (let intento = 0; intento < 5; intento++) {
    const codigo = nuevoCodigo();
    const r = await db
      .insert(pedidos)
      .values({
        codigo,
        token,
        productoId: p.id,
        productoNombre: p.nombre,
        productoSlug: p.slug,
        tipo: p.estado === "en_stock" ? "compra" : "reserva",
        cantidad,
        precioUnitCentimos: p.precioCentimos,
        adelantoUnitCentimos: p.estado === "preventa" ? p.adelantoCentimos : null,
        llegadaEstimada: p.llegadaEstimada,
        nombre,
        correo,
        celular,
      })
      .onConflictDoNothing({ target: pedidos.codigo })
      .returning({ codigo: pedidos.codigo });
    if (r.length) redirect(`/pedido/${codigo}?t=${token}`);
  }
  return { error: "No pudimos crear el pedido. Intenta de nuevo." };
}

async function pagar(codigo: string, token: string, entrada: Parameters<typeof pagarPedido>[1]): Promise<EstadoForm> {
  const ip = await ipCliente();
  if (!permitir(`pago:${ip}`, 12, 10 * 60 * 1000)) return { error: "Demasiados intentos de pago. Espera unos minutos." };
  const p = await pedidoConToken(codigo, token);
  if (!p) return { error: "No encontramos el pedido." };
  const r = await pagarPedido(p.id, entrada);
  return "error" in r ? { error: r.error } : { ok: "Pago aprobado" };
}

export async function pagarSimulado(codigo: string, token: string, aprobar: boolean) {
  return pagar(codigo, token, { pasarela: "simulada", aprobar });
}

export async function pagarConCulqi(codigo: string, token: string, tokenCulqi: string) {
  if (!/^[\w-]{6,80}$/.test(tokenCulqi)) return { error: "El token de la tarjeta no es válido." };
  return pagar(codigo, token, { pasarela: "culqi", token: tokenCulqi });
}

export async function unirseListaEspera(_prev: EstadoForm, form: FormData): Promise<EstadoForm> {
  const correo = texto(form, "correo", 200).toLowerCase();
  if (!CORREO.test(correo)) return { error: "El correo no parece válido." };
  const ip = await ipCliente();
  if (!permitir(`espera:${ip}`, 10, 60 * 60 * 1000)) return { error: "Demasiados intentos. Prueba más tarde." };
  const [p] = await db.select({ id: productos.id, estado: productos.estado }).from(productos).where(eq(productos.slug, texto(form, "slug", 80)));
  if (!p) return { error: "No encontramos la pieza." };
  if (p.estado !== "agotado") return { error: "Esta pieza ya está disponible: recarga la página." };
  await db.insert(listaEspera).values({ productoId: p.id, correo, token: nuevoToken() }).onConflictDoNothing();
  return { ok: "Listo. Te escribimos una sola vez, cuando vuelva." };
}

export async function darDeBaja(form: FormData) {
  const token = texto(form, "t", 60);
  if (token) await db.delete(listaEspera).where(eq(listaEspera.token, token));
  redirect("/baja?hecho=1");
}
