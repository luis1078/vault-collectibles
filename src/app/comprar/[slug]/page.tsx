import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { productoPorSlug } from "@/db/consultas";
import { FormCompra } from "@/components/tienda/FormCompra";
import { diasHasta, sku } from "@/lib/etiquetas";
import { urlImagen } from "@/lib/imagenes";
import { fondoProducto } from "@/lib/arte";
import { modoPasarela } from "@/lib/pasarela";
import { maximoPorPedido } from "@/lib/pedidos";
import { soles } from "@/lib/precios";

type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = { title: "Comprar", robots: { index: false } };

export default async function Comprar({ params }: Props) {
  const { slug } = await params;
  const d = await productoPorSlug(slug);
  if (!d) notFound();
  const p = d.producto;
  const reserva = p.estado === "preventa";
  const disponible =
    (p.estado === "en_stock" && p.stock > 0) || (reserva && !(p.reservaHasta && diasHasta(p.reservaHasta) < 0));
  const img = d.imagenes[0];

  return (
    <div className="contenedor compra">
      <nav className="migas" aria-label="Ruta">
        <Link href="/catalogo">Catálogo</Link> / <Link href={`/p/${p.slug}`}>{p.nombre}</Link> /{" "}
        <span aria-current="page">{reserva ? "Reservar" : "Comprar"}</span>
      </nav>
      <h1>{reserva ? "Reservar pieza" : "Comprar"}</h1>

      <div className="compra-rejilla">
        <aside className="compra-resumen" aria-label="Resumen">
          {img ? (
            <div className="compra-img con-fondo" style={{ "--fondo-foto": fondoProducto(p.slug) } as React.CSSProperties}>
              <img src={urlImagen(img.ruta)} alt={img.alt || p.nombre} />
            </div>
          ) : null}
          <p className="compra-nombre">{p.nombre}</p>
          <p className="ficha-sku">{sku(p.id)}</p>
          <dl className="compra-montos">
            <dt>Precio</dt>
            <dd>{soles(p.precioCentimos)}</dd>
            {reserva ? (
              <>
                <dt>Adelanto hoy</dt>
                <dd>{soles(p.adelantoCentimos ?? 0)}</dd>
                <dt>Llegada estimada</dt>
                <dd>{p.llegadaEstimada ?? "por confirmar"}</dd>
              </>
            ) : (
              <>
                <dt>Disponibles</dt>
                <dd>{p.stock}</dd>
              </>
            )}
          </dl>
        </aside>

        <div>
          {disponible ? (
            <>
              <FormCompra
                slug={p.slug}
                reserva={reserva}
                precio={p.precioCentimos}
                adelanto={p.adelantoCentimos ?? 0}
                maximo={maximoPorPedido(p)}
              />
              <p className="compra-nota">
                {modoPasarela() === "culqi"
                  ? "El pago es con Culqi en modo prueba: no se cobra nada."
                  : "El pago es simulado: esta tienda es una demo y no cobra nada."}{" "}
                Tus datos solo se usan para este pedido.
              </p>
            </>
          ) : (
            <p className="error" role="alert">
              Esta pieza ya no está disponible para {reserva ? "reservar" : "comprar"}. <Link href={`/p/${p.slug}`}>Volver a la ficha</Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
