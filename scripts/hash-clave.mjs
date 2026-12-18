// Lee una contraseña por la entrada estándar y escribe su hash scrypt
// en el formato que espera src/lib/auth.ts:  scrypt:<sal>:<hash>  (base64url, sin "$").
import { randomBytes, scryptSync } from "node:crypto";

let clave = "";
process.stdin.setEncoding("utf8");
for await (const trozo of process.stdin) clave += trozo;
clave = clave.replace(/\r?\n$/, "");

if (clave.length < 10) {
  console.error("La contraseña debe tener al menos 10 caracteres.");
  process.exit(1);
}

const sal = randomBytes(16);
const hash = scryptSync(clave, sal, 64);
console.log(`scrypt:${sal.toString("base64url")}:${hash.toString("base64url")}`);
