const formato = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });

/** 125000 -> "S/ 1,250.00" */
export function soles(centimos: number): string {
  return formato.format(centimos / 100);
}

/** "1,250.50" / "S/ 1250.5" / "1250" -> céntimos (entero). null si no es un monto válido. */
export function aCentimos(texto: string): number | null {
  const limpio = texto.trim().replace(/^S\/\.?/i, "").replace(/[\s,]/g, "");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(limpio)) return null;
  return Math.round(Number(limpio) * 100);
}

/** Céntimos -> texto para un <input> ("1250.50"). */
export function aTexto(centimos: number | null | undefined): string {
  if (centimos == null) return "";
  return (centimos / 100).toFixed(2);
}

export function saldoCentimos(p: { precioCentimos: number; adelantoCentimos: number | null }): number {
  return p.precioCentimos - (p.adelantoCentimos ?? 0);
}
