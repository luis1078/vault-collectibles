import type { Producto } from "@/db/schema";
import { saldoCentimos, soles } from "./precios";

export function urlBase(): string {
  return (process.env.URL_BASE ?? "http://localhost:3000").replace(/\/+$/, "");
}

type Datos = Pick<
  Producto,
  "slug" | "nombre" | "escala" | "estado" | "precioCentimos" | "adelantoCentimos" | "llegadaEstimada"
>;

/** Mensaje prellenado según el estado del producto. */
export function mensajeWhatsApp(p: Datos): string {
  const enlace = `${urlBase()}/p/${p.slug}`;
  const escala = p.escala === "sin_escala" ? "" : ` (escala ${p.escala})`;
  switch (p.estado) {
    case "preventa": {
      const llegada = p.llegadaEstimada ? ` (llegada estimada: ${p.llegadaEstimada})` : "";
      return [
        `Hola, quiero reservar *${p.nombre}*${escala} en preventa.`,
        `Adelanto: ${soles(p.adelantoCentimos ?? 0)} · Saldo a la llegada: ${soles(saldoCentimos(p))}${llegada}.`,
        enlace,
      ].join("\n");
    }
    case "agotado":
      return [`Hola, ¿van a reponer *${p.nombre}*${escala}? Me gustaría que me avisen.`, enlace].join("\n");
    default:
      return [`Hola, me interesa *${p.nombre}*${escala} a ${soles(p.precioCentimos)}. ¿Sigue disponible?`, enlace].join(
        "\n",
      );
  }
}

/** Enlace wa.me, o null si no hay número configurado. */
export function enlaceWhatsApp(p: Datos): string | null {
  const numero = (process.env.WHATSAPP_NUMERO ?? "").replace(/\D/g, "");
  if (!numero) return null;
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensajeWhatsApp(p))}`;
}
