CREATE TYPE "public"."concepto_pago" AS ENUM('total', 'adelanto', 'saldo');--> statement-breakpoint
CREATE TYPE "public"."estado_pedido" AS ENUM('pendiente_pago', 'adelanto_pagado', 'en_produccion', 'saldo_pendiente', 'pagado', 'enviado', 'entregado', 'cancelado');--> statement-breakpoint
CREATE TYPE "public"."tipo_pedido" AS ENUM('compra', 'reserva');--> statement-breakpoint
CREATE TABLE "lista_espera" (
	"id" serial PRIMARY KEY NOT NULL,
	"producto_id" integer NOT NULL,
	"correo" text NOT NULL,
	"token" text NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"avisado_en" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "pagos" (
	"id" serial PRIMARY KEY NOT NULL,
	"pedido_id" integer NOT NULL,
	"concepto" "concepto_pago" NOT NULL,
	"monto_centimos" integer NOT NULL,
	"pasarela" text NOT NULL,
	"referencia" text,
	"aprobado" boolean NOT NULL,
	"detalle" text DEFAULT '' NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pedidos" (
	"id" serial PRIMARY KEY NOT NULL,
	"codigo" text NOT NULL,
	"token" text NOT NULL,
	"producto_id" integer,
	"producto_nombre" text NOT NULL,
	"producto_slug" text NOT NULL,
	"tipo" "tipo_pedido" NOT NULL,
	"cantidad" integer NOT NULL,
	"precio_unit_centimos" integer NOT NULL,
	"adelanto_unit_centimos" integer,
	"llegada_estimada" text,
	"nombre" text NOT NULL,
	"correo" text NOT NULL,
	"celular" text NOT NULL,
	"estado" "estado_pedido" DEFAULT 'pendiente_pago' NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pedidos_codigo_unique" UNIQUE("codigo"),
	CONSTRAINT "cantidad_valida" CHECK (cantidad BETWEEN 1 AND 5),
	CONSTRAINT "reserva_con_adelanto" CHECK (tipo <> 'reserva' OR adelanto_unit_centimos > 0)
);
--> statement-breakpoint
ALTER TABLE "lista_espera" ADD CONSTRAINT "lista_espera_producto_id_productos_id_fk" FOREIGN KEY ("producto_id") REFERENCES "public"."productos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_pedido_id_pedidos_id_fk" FOREIGN KEY ("pedido_id") REFERENCES "public"."pedidos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_producto_id_productos_id_fk" FOREIGN KEY ("producto_id") REFERENCES "public"."productos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "lista_espera_producto_correo" ON "lista_espera" USING btree ("producto_id","correo");--> statement-breakpoint
CREATE INDEX "pagos_pedido_idx" ON "pagos" USING btree ("pedido_id");--> statement-breakpoint
CREATE INDEX "pedidos_estado_idx" ON "pedidos" USING btree ("estado","creado_en");