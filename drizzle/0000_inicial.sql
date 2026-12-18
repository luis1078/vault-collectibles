CREATE TYPE "public"."escala_producto" AS ENUM('1/4', '1/6', '1/7', '1/10', 'sin_escala');--> statement-breakpoint
CREATE TYPE "public"."estado_producto" AS ENUM('en_stock', 'preventa', 'agotado', 'borrador');--> statement-breakpoint
CREATE TABLE "fabricantes" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"slug" text NOT NULL,
	CONSTRAINT "fabricantes_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "franquicias" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"slug" text NOT NULL,
	CONSTRAINT "franquicias_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "imagenes" (
	"id" serial PRIMARY KEY NOT NULL,
	"producto_id" integer NOT NULL,
	"ruta" text NOT NULL,
	"alt" text DEFAULT '' NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "productos" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"nombre" text NOT NULL,
	"franquicia_id" integer NOT NULL,
	"fabricante_id" integer NOT NULL,
	"escala" "escala_producto" NOT NULL,
	"alto_cm" integer,
	"material" text,
	"edicion_limitada" integer,
	"descripcion" text DEFAULT '' NOT NULL,
	"precio_centimos" integer NOT NULL,
	"estado" "estado_producto" DEFAULT 'borrador' NOT NULL,
	"stock" integer DEFAULT 0 NOT NULL,
	"destacado" boolean DEFAULT false NOT NULL,
	"adelanto_centimos" integer,
	"reserva_hasta" date,
	"llegada_estimada" text,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "productos_slug_unique" UNIQUE("slug"),
	CONSTRAINT "precio_positivo" CHECK (precio_centimos > 0),
	CONSTRAINT "stock_no_negativo" CHECK (stock >= 0),
	CONSTRAINT "preventa_con_adelanto" CHECK (estado <> 'preventa' OR (adelanto_centimos IS NOT NULL AND adelanto_centimos > 0 AND adelanto_centimos < precio_centimos))
);
--> statement-breakpoint
ALTER TABLE "imagenes" ADD CONSTRAINT "imagenes_producto_id_productos_id_fk" FOREIGN KEY ("producto_id") REFERENCES "public"."productos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "productos" ADD CONSTRAINT "productos_franquicia_id_franquicias_id_fk" FOREIGN KEY ("franquicia_id") REFERENCES "public"."franquicias"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "productos" ADD CONSTRAINT "productos_fabricante_id_fabricantes_id_fk" FOREIGN KEY ("fabricante_id") REFERENCES "public"."fabricantes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "imagenes_producto_idx" ON "imagenes" USING btree ("producto_id","orden");--> statement-breakpoint
CREATE INDEX "productos_estado_idx" ON "productos" USING btree ("estado");--> statement-breakpoint
CREATE INDEX "productos_franquicia_idx" ON "productos" USING btree ("franquicia_id");--> statement-breakpoint
CREATE INDEX "productos_escala_idx" ON "productos" USING btree ("escala");--> statement-breakpoint
CREATE INDEX "productos_precio_idx" ON "productos" USING btree ("precio_centimos");