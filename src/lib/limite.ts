// Límite simple de intentos por IP (en memoria: se reinicia con el contenedor, suficiente para una demo).
const cubetas = new Map<string, { n: number; desde: number }>();

/** true si todavía se permite; cada llamada permitida cuenta como un intento. */
export function permitir(clave: string, maximo: number, ventanaMs: number): boolean {
  const ahora = Date.now();
  const r = cubetas.get(clave);
  if (!r || ahora - r.desde > ventanaMs) {
    cubetas.set(clave, { n: 1, desde: ahora });
    if (cubetas.size > 5000) for (const [k, v] of cubetas) if (ahora - v.desde > 3_600_000) cubetas.delete(k);
    return true;
  }
  if (r.n >= maximo) return false;
  r.n++;
  return true;
}
