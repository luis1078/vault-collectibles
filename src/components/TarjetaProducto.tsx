import type React from "react";
import Link from "next/link";
import type { Tarjeta } from "@/db/consultas";
import { NOMBRE_ESCALA, NOMBRE_ESTADO, sku } from "@/lib/etiquetas";
import { soles } from "@/lib/precios";
import { urlImagen } from "@/lib/imagenes";
import { fondoProducto } from "@/lib/arte";

export function Insignia({ estado, stock }: { estado: Tarjeta["estado"]; stock: number }) {
  if (estado === "en_stock" && stock > 0 && stock <= 3) {
    return <span className="insignia ultimas">{stock === 1 ? "Última unidad" : `Últimas ${stock}`}</span>;
  }
  return <span className={`insignia ${estado}`}>{NOMBRE_ESTADO[estado]}</span>;
}

export function TarjetaProducto({ p }: { p: Tarjeta }) {
  return (
    <Link href={`/p/${p.slug}`} className={`tarjeta ${p.estado}`}>
      <div className="tarjeta-img con-fondo" style={{ "--fondo-foto": fondoProducto(p.slug) } as React.CSSProperties}>
        {p.imagen ? <img src={urlImagen(p.imagen.ruta)} alt="" loading="lazy" width={400} height={500} /> : null}
        <div className="tarjeta-etiquetas">
          <Insignia estado={p.estado} stock={p.stock} />
          {p.edicionLimitada ? <span className="insignia edicion">Ed. {p.edicionLimitada}</span> : null}
        </div>
      </div>
      <div className="tarjeta-cuerpo">
        <div className="tarjeta-meta">
          <span>{p.franquicia}</span>
          <span>{p.escala === "sin_escala" ? "Sin escala" : `Escala ${NOMBRE_ESCALA[p.escala]}`}</span>
        </div>
        <h3 className="tarjeta-nombre">{p.nombre}</h3>
        <span className="tarjeta-precio">{soles(p.precioCentimos)}</span>
        {p.estado === "preventa" && p.adelantoCentimos ? (
          <span className="tarjeta-detalle">
            <strong>Reserva con {soles(p.adelantoCentimos)}</strong>
            {p.llegadaEstimada ? ` · Llega ${p.llegadaEstimada}` : ""}
          </span>
        ) : (
          <span className="tarjeta-detalle">{sku(p.id)}</span>
        )}
      </div>
    </Link>
  );
}

export function Rejilla({ items }: { items: Tarjeta[] }) {
  return (
    <div className="rejilla">
      {items.map((p) => (
        <TarjetaProducto key={p.id} p={p} />
      ))}
    </div>
  );
}
