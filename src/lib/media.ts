import { randomBytes } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export const MAX_BYTES = 5 * 1024 * 1024;
export const NOMBRE_VALIDO = /^[a-f0-9]{24}\.(jpg|png|webp)$/;

export function carpetaMedia(): string {
  return process.env.MEDIA_DIR ?? path.join(/*turbopackIgnore: true*/ process.cwd(), "data", "media");
}

/** Reconoce el formato por los primeros bytes (no por la extensión ni el tipo que manda el navegador). */
function formato(b: Buffer): "jpg" | "png" | "webp" | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.length > 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "webp";
  return null;
}

/** Guarda la foto con un nombre aleatorio y devuelve su ruta pública ("/media/…"). */
export async function guardarFoto(archivo: File): Promise<{ ruta: string } | { error: string }> {
  if (archivo.size === 0) return { error: "Elige una imagen." };
  if (archivo.size > MAX_BYTES) return { error: "La imagen pesa más de 5 MB." };
  const datos = Buffer.from(await archivo.arrayBuffer());
  const ext = formato(datos);
  if (!ext) return { error: "Solo se aceptan imágenes JPG, PNG o WebP." };
  const nombre = `${randomBytes(12).toString("hex")}.${ext}`;
  await mkdir(carpetaMedia(), { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ carpetaMedia(), nombre), datos, { flag: "wx" });
  return { ruta: `/media/${nombre}` };
}

/** Borra el archivo si la ruta es de una foto subida (las ilustraciones /arte/ no son archivos). */
export async function borrarFoto(ruta: string) {
  const nombre = ruta.startsWith("/media/") ? ruta.slice(7) : "";
  if (!NOMBRE_VALIDO.test(nombre)) return;
  await unlink(path.join(/*turbopackIgnore: true*/ carpetaMedia(), nombre)).catch(() => {});
}
