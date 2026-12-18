// Correos de la tienda. Con RESEND_API_KEY salen de verdad por Resend (desde CORREO_DE, dominio verificado);
// si no, van al buzón de pruebas Mailpit (contenedor tienda-correo, se ve en http://IP:8025) y no le llegan a nadie.
import { urlBase } from "./whatsapp";

type Correo = { para: string; asunto: string; texto: string; html: string };

const DE = () => process.env.CORREO_DE ?? "Vault Collectibles <tienda@nobodi.dev>";
const TOPE_DIARIO = Number(process.env.CORREO_TOPE_DIARIO ?? 80); // Resend gratis = 100 al día
let dia = "";
let enviadosHoy = 0;

export function modoCorreo(): "resend" | "mailpit" {
  return process.env.RESEND_API_KEY ? "resend" : "mailpit";
}

function separar(de: string) {
  const m = de.match(/^(.*)<(.+)>$/);
  return m ? { Name: m[1].trim(), Email: m[2].trim() } : { Name: "", Email: de.trim() };
}

/** Manda un correo. Nunca lanza: un correo que falla no debe tumbar un pago. Devuelve si salió. */
export async function enviarCorreo(c: Correo): Promise<boolean> {
  const hoy = new Date().toISOString().slice(0, 10);
  if (hoy !== dia) [dia, enviadosHoy] = [hoy, 0];
  if (enviadosHoy >= TOPE_DIARIO) {
    console.warn(`[correo] tope diario (${TOPE_DIARIO}) alcanzado: no se envió "${c.asunto}"`);
    return false;
  }
  try {
    let r: Response;
    if (modoCorreo() === "resend") {
      r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: DE(), to: [c.para], subject: c.asunto, text: c.texto, html: c.html }),
        signal: AbortSignal.timeout(10_000),
      });
    } else {
      const base = (process.env.MAILPIT_URL ?? "http://tienda-correo:8025").replace(/\/+$/, "");
      r = await fetch(`${base}/api/v1/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ From: separar(DE()), To: [{ Email: c.para }], Subject: c.asunto, Text: c.texto, HTML: c.html }),
        signal: AbortSignal.timeout(5_000),
      });
    }
    if (!r.ok) {
      console.warn(`[correo] ${modoCorreo()} respondió ${r.status}: ${(await r.text()).slice(0, 200)}`);
      return false;
    }
    enviadosHoy++;
    return true;
  } catch (e) {
    console.warn(`[correo] no se pudo enviar (${modoCorreo()}): ${(e as Error).message}`);
    return false;
  }
}

const escapar = (t: string) =>
  t.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

/** Arma un correo sencillo: párrafos + un botón opcional + pie. */
export function plantilla(o: { para: string; asunto: string; parrafos: string[]; boton?: { texto: string; url: string }; pie?: string }): Correo {
  const pie = o.pie ?? "Vault Collectibles es una tienda de demostración: los productos y los pagos son ficticios.";
  const texto = [...o.parrafos, o.boton ? `${o.boton.texto}: ${o.boton.url}` : "", "", pie, urlBase()].filter((l, i, a) => l || a[i - 1]).join("\n\n");
  const html = `<!doctype html><html><body style="margin:0;background:#f3f1ec;font-family:Arial,Helvetica,sans-serif;color:#141414">
<div style="max-width:560px;margin:0 auto;padding:28px 20px">
<p style="font-weight:800;letter-spacing:.08em;font-size:18px;margin:0 0 20px">VAULT <span style="font-weight:400;font-size:11px;letter-spacing:.3em">COLLECTIBLES</span></p>
<div style="background:#fff;border:1px solid #d9d5cc;padding:24px">
${o.parrafos.map((p) => `<p style="margin:0 0 14px;line-height:1.5">${escapar(p)}</p>`).join("\n")}
${o.boton ? `<p style="margin:22px 0 4px"><a href="${escapar(o.boton.url)}" style="background:#d2361f;color:#fff;text-decoration:none;font-weight:700;padding:12px 20px;display:inline-block;text-transform:uppercase;font-size:13px;letter-spacing:.06em">${escapar(o.boton.texto)}</a></p>` : ""}
</div>
<p style="font-size:12px;color:#6b665d;line-height:1.5;margin:16px 0 0">${escapar(pie)}</p>
</div></body></html>`;
  return { para: o.para, asunto: o.asunto, texto, html };
}
