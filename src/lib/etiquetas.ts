import type { Escala, Estado } from "./constantes";

export const NOMBRE_ESTADO: Record<Estado, string> = {
  en_stock: "En stock",
  preventa: "Preventa",
  agotado: "Agotado",
  borrador: "Borrador",
};

export const NOMBRE_ESCALA: Record<Escala, string> = {
  "1/4": "1/4",
  "1/6": "1/6",
  "1/7": "1/7",
  "1/10": "1/10",
  sin_escala: "Sin escala",
};

const fecha = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** "2027-01-05" -> "5 de enero de 2027" */
export function fechaLarga(iso: string): string {
  return fecha.format(new Date(`${iso}T00:00:00Z`));
}

/** Días que faltan hasta una fecha "AAAA-MM-DD" (hora de Lima). Negativo si ya pasó. */
export function diasHasta(iso: string): number {
  const hoyLima = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());
  return Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${hoyLima}T00:00:00Z`)) / 86_400_000);
}

export function hoyLima(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());
}

/** "Guardián del Ocaso 1/6!" -> "guardian-del-ocaso-1-6" */
export function aSlug(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Código de catálogo visible: 6 -> "VC-0006". */
export function sku(id: number): string {
  return `VC-${String(id).padStart(4, "0")}`;
}
