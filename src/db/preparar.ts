import path from "node:path";
import { count } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db } from "./index";
import { productos } from "./schema";
import { cargarSemilla } from "./semilla";

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Se llama una vez al arrancar el servidor (src/instrumentation.ts):
// aplica las migraciones pendientes y, si la tienda está vacía, carga los datos ficticios.
export async function prepararBase() {
  for (let intento = 1; ; intento++) {
    try {
      await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
      break;
    } catch (e) {
      if (intento >= 15) throw e;
      console.warn(`[base] todavía no responde (intento ${intento}): ${(e as Error).message}`);
      await esperar(2000);
    }
  }

  const [{ total }] = await db.select({ total: count() }).from(productos);
  if (total === 0 && process.env.SEMILLA !== "no") {
    const n = await cargarSemilla();
    console.log(`[base] tienda vacía: cargué ${n} productos de demostración`);
  }
}
