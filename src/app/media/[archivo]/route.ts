import { readFile } from "node:fs/promises";
import path from "node:path";
import { carpetaMedia, NOMBRE_VALIDO } from "@/lib/media";

const TIPOS = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

export async function GET(_req: Request, ctx: { params: Promise<{ archivo: string }> }) {
  const { archivo } = await ctx.params;
  if (!NOMBRE_VALIDO.test(archivo)) return new Response("No encontrado", { status: 404 });
  try {
    const datos = await readFile(path.join(/*turbopackIgnore: true*/ carpetaMedia(), archivo));
    const ext = archivo.split(".").pop() as keyof typeof TIPOS;
    return new Response(new Uint8Array(datos), {
      headers: {
        "Content-Type": TIPOS[ext],
        // el nombre es aleatorio y nunca se reutiliza: se puede guardar "para siempre"
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("No encontrado", { status: 404 });
  }
}
