import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

import { ESCALAS, ESTADOS } from "../lib/constantes";

export { ESCALAS, ESTADOS, type Escala, type Estado } from "../lib/constantes";

export const estadoProducto = pgEnum("estado_producto", ESTADOS);
export const escalaProducto = pgEnum("escala_producto", ESCALAS);

export const franquicias = pgTable("franquicias", {
  id: serial("id").primaryKey(),
  nombre: text("nombre").notNull(),
  slug: text("slug").notNull().unique(),
});

export const fabricantes = pgTable("fabricantes", {
  id: serial("id").primaryKey(),
  nombre: text("nombre").notNull(),
  slug: text("slug").notNull().unique(),
});

// Precios en céntimos de sol (enteros): S/ 1 250,00 = 125000. Nada de decimales flotantes.
export const productos = pgTable(
  "productos",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    nombre: text("nombre").notNull(),
    franquiciaId: integer("franquicia_id")
      .notNull()
      .references(() => franquicias.id, { onDelete: "restrict" }),
    fabricanteId: integer("fabricante_id")
      .notNull()
      .references(() => fabricantes.id, { onDelete: "restrict" }),
    escala: escalaProducto("escala").notNull(),
    altoCm: integer("alto_cm"),
    material: text("material"),
    edicionLimitada: integer("edicion_limitada"), // n.º de piezas; null = sin límite
    descripcion: text("descripcion").notNull().default(""),
    precioCentimos: integer("precio_centimos").notNull(),
    estado: estadoProducto("estado").notNull().default("borrador"),
    stock: integer("stock").notNull().default(0),
    destacado: boolean("destacado").notNull().default(false),
    // preventa: se paga el adelanto al reservar y el saldo (precio - adelanto) a la llegada
    adelantoCentimos: integer("adelanto_centimos"),
    reservaHasta: date("reserva_hasta"), // "AAAA-MM-DD"
    llegadaEstimada: text("llegada_estimada"), // texto libre: "T3 2027", "Agosto 2027"
    creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp("actualizado_en", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("precio_positivo", sql`precio_centimos > 0`),
    check("stock_no_negativo", sql`stock >= 0`),
    check(
      "preventa_con_adelanto",
      sql`estado <> 'preventa' OR (adelanto_centimos IS NOT NULL AND adelanto_centimos > 0 AND adelanto_centimos < precio_centimos)`,
    ),
    index("productos_estado_idx").on(t.estado),
    index("productos_franquicia_idx").on(t.franquiciaId),
    index("productos_escala_idx").on(t.escala),
    index("productos_precio_idx").on(t.precioCentimos),
  ],
);

export const imagenes = pgTable(
  "imagenes",
  {
    id: serial("id").primaryKey(),
    productoId: integer("producto_id")
      .notNull()
      .references(() => productos.id, { onDelete: "cascade" }),
    // "/arte/<slug>/1.svg" (ilustración generada) o "/media/<archivo>" (foto subida en el admin)
    ruta: text("ruta").notNull(),
    alt: text("alt").notNull().default(""),
    orden: integer("orden").notNull().default(0),
    // foto hecha con IA (Stable Diffusion en el homelab): la ficha lo avisa debajo de la imagen
    generadaIa: boolean("generada_ia").notNull().default(false),
  },
  (t) => [index("imagenes_producto_idx").on(t.productoId, t.orden)],
);

export type Producto = typeof productos.$inferSelect;
export type Imagen = typeof imagenes.$inferSelect;
export type Franquicia = typeof franquicias.$inferSelect;
export type Fabricante = typeof fabricantes.$inferSelect;
