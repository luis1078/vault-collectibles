import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

// Un solo administrador: usuario y hash de la contraseña en el .env (scripts/configurar.sh).
// La sesión es una cookie firmada con HMAC: "<vence>.<firma>". No hace falta tabla de sesiones.

const COOKIE = "vault_admin";
const DURACION_SEG = 8 * 60 * 60;

function secreto(): string {
  const s = process.env.SESSION_SECRET ?? "";
  if (s.length < 32) throw new Error("SESSION_SECRET falta o es muy corto (mínimo 32 caracteres).");
  return s;
}

function firmar(vence: number): string {
  return createHmac("sha256", secreto()).update(`admin:${vence}`).digest("base64url");
}

function iguales(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && timingSafeEqual(a, b);
}

export function claveCorrecta(usuario: string, clave: string): boolean {
  const esperado = process.env.ADMIN_USUARIO ?? "admin";
  const [tipo, sal, hash] = (process.env.ADMIN_HASH ?? "").split(":");
  if (tipo !== "scrypt" || !sal || !hash) return false;
  const calculado = scryptSync(clave, Buffer.from(sal, "base64url"), 64);
  const okClave = iguales(calculado, Buffer.from(hash, "base64url"));
  const okUsuario = iguales(Buffer.from(usuario), Buffer.from(esperado));
  return okClave && okUsuario;
}

export function adminConfigurado(): boolean {
  return (process.env.ADMIN_HASH ?? "").startsWith("scrypt:");
}

export async function iniciarSesionAdmin() {
  const vence = Math.floor(Date.now() / 1000) + DURACION_SEG;
  const jar = await cookies();
  jar.set(COOKIE, `${vence}.${firmar(vence)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: await esHttps(),
    path: "/",
    maxAge: DURACION_SEG,
  });
}

/**
 * Detrás de Cloudflare + Caddy la petición llega por http. Cloudflare deja "Cf-Visitor: {"scheme":"https"}"
 * (Caddy la deja pasar; en cambio reescribe X-Forwarded-Proto). Por la LAN (http://…:3100) la cookie no
 * puede ser "secure" o el navegador la descarta.
 */
async function esHttps(): Promise<boolean> {
  const h = await headers();
  return (
    (h.get("cf-visitor") ?? "").includes('"https"') ||
    (h.get("x-forwarded-proto") ?? "").split(",")[0].trim() === "https"
  );
}

export async function cerrarSesionAdmin() {
  (await cookies()).delete(COOKIE);
}

export async function esAdmin(): Promise<boolean> {
  const valor = (await cookies()).get(COOKIE)?.value ?? "";
  const [venceTxt, firma] = valor.split(".");
  const vence = Number(venceTxt);
  if (!firma || !Number.isInteger(vence) || vence < Date.now() / 1000) return false;
  return iguales(Buffer.from(firma), Buffer.from(firmar(vence)));
}

/** Para páginas y server actions del admin: si no hay sesión, al login. */
export async function exigirAdmin() {
  if (!(await esAdmin())) redirect("/admin/login");
}

// ------------------------------------------------------------ límite de intentos de login

const intentos = new Map<string, { n: number; desde: number }>();
const MAX_INTENTOS = 5;
const VENTANA_MS = 15 * 60 * 1000;

export async function ipCliente(): Promise<string> {
  const h = await headers();
  return (h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "local").trim();
}

export function bloqueado(ip: string): boolean {
  const r = intentos.get(ip);
  if (!r) return false;
  if (Date.now() - r.desde > VENTANA_MS) {
    intentos.delete(ip);
    return false;
  }
  return r.n >= MAX_INTENTOS;
}

export function anotarFallo(ip: string) {
  const r = intentos.get(ip);
  if (!r || Date.now() - r.desde > VENTANA_MS) intentos.set(ip, { n: 1, desde: Date.now() });
  else r.n++;
}

export function limpiarFallos(ip: string) {
  intentos.delete(ip);
}
