import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Una sola conexión compartida (en desarrollo, Next recarga módulos: se guarda en globalThis).
const global_ = globalThis as unknown as { _sqlTienda?: ReturnType<typeof postgres> };

export const sql =
  global_._sqlTienda ??
  postgres(process.env.DATABASE_URL ?? "postgres://tienda@localhost:5432/tienda", {
    max: 5,
    idle_timeout: 30,
    onnotice: () => {},
  });

if (process.env.NODE_ENV !== "production") global_._sqlTienda = sql;

export const db = drizzle(sql, { schema });
