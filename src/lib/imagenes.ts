// Las ilustraciones /arte/ se guardan en caché (navegador y Cloudflare). Al cambiar cómo se dibujan,
// se sube ARTE_VERSION y la dirección cambia: así nadie ve la versión vieja.
export const ARTE_VERSION = "4";

export function urlImagen(ruta: string): string {
  return ruta.startsWith("/arte/") ? `${ruta}?v=${ARTE_VERSION}` : ruta;
}
