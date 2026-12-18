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
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { CONCEPTOS_PAGO, ESCALAS, ESTADOS, ESTADOS_PEDIDO, TIPOS_PEDIDO } from "../lib/constantes";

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

// ------------------------------------------------------------------ Fase 2: pedidos

export const estadoPedido = pgEnum("estado_pedido", ESTADOS_PEDIDO);
export const tipoPedido = pgEnum("tipo_pedido", TIPOS_PEDIDO);
export const conceptoPago = pgEnum("concepto_pago", CONCEPTOS_PAGO);

// Un producto por pedido. Nombre y precios se copian al crearlo: si luego cambia el producto, el pedido no.
export const pedidos = pgTable(
  "pedidos",
  {
    id: serial("id").primaryKey(),
    codigo: text("codigo").notNull().unique(), // "PED-7K2M9Q": lo ve el cliente
    token: text("token").notNull(), // va en el enlace privado del pedido (?t=…)
    productoId: integer("producto_id").references(() => productos.id, { onDelete: "set null" }),
    productoNombre: text("producto_nombre").notNull(),
    productoSlug: text("producto_slug").notNull(),
    tipo: tipoPedido("tipo").notNull(),
    cantidad: integer("cantidad").notNull(),
    precioUnitCentimos: integer("precio_unit_centimos").notNull(),
    adelantoUnitCentimos: integer("adelanto_unit_centimos"), // solo reservas
    llegadaEstimada: text("llegada_estimada"),
    nombre: text("nombre").notNull(),
    correo: text("correo").notNull(),
    celular: text("celular").notNull(),
    estado: estadoPedido("estado").notNull().default("pendiente_pago"),
    creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp("actualizado_en", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("cantidad_valida", sql`cantidad BETWEEN 1 AND 5`),
    check("reserva_con_adelanto", sql`tipo <> 'reserva' OR adelanto_unit_centimos > 0`),
    index("pedidos_estado_idx").on(t.estado, t.creadoEn),
  ],
);

// Cada intento de cobro, aprobado o rechazado (con la pasarela simulada o Culqi en modo prueba).
export const pagos = pgTable(
  "pagos",
  {
    id: serial("id").primaryKey(),
    pedidoId: integer("pedido_id")
      .notNull()
      .references(() => pedidos.id, { onDelete: "cascade" }),
    concepto: conceptoPago("concepto").notNull(),
    montoCentimos: integer("monto_centimos").notNull(),
    pasarela: text("pasarela").notNull(), // "simulada" | "culqi"
    referencia: text("referencia"), // id del cargo en Culqi
    aprobado: boolean("aprobado").notNull(),
    detalle: text("detalle").notNull().default(""),
    creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("pagos_pedido_idx").on(t.pedidoId)],
);

// "Avísame cuando vuelva": un correo por producto. avisado_en se llena al mandar el aviso.
export const listaEspera = pgTable(
  "lista_espera",
  {
    id: serial("id").primaryKey(),
    productoId: integer("producto_id")
      .notNull()
      .references(() => productos.id, { onDelete: "cascade" }),
    correo: text("correo").notNull(),
    token: text("token").notNull(), // para darse de baja
    creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
    avisadoEn: timestamp("avisado_en", { withTimezone: true }),
  },
  (t) => [uniqueIndex("lista_espera_producto_correo").on(t.productoId, t.correo)],
);

export type Pedido = typeof pedidos.$inferSelect;
export type Pago = typeof pagos.$inferSelect;
export type Producto = typeof productos.$inferSelect;
export type Imagen = typeof imagenes.$inferSelect;
export type Franquicia = typeof franquicias.$inferSelect;
export type Fabricante = typeof fabricantes.$inferSelect;
