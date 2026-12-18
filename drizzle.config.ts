import { defineConfig } from "drizzle-kit";

// Solo para generar migraciones (npm run db:generar). La app las aplica sola al arrancar.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
});
