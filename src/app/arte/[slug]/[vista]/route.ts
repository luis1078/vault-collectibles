import { dibujarFigura } from "@/lib/arte";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string; vista: string }> }) {
  const { slug, vista } = await ctx.params;
  const m = /^([123])\.svg$/.exec(vista);
  if (!m || !/^[a-z0-9-]{1,80}$/.test(slug)) return new Response("No encontrado", { status: 404 });
  return new Response(dibujarFigura(slug, Number(m[1]) as 1 | 2 | 3), {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      // la URL lleva ?v=<versión> (lib/imagenes.ts): se puede guardar mucho tiempo
      "Cache-Control": "public, max-age=604800",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
}
