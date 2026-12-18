import Link from "next/link";
import type { Tarjeta } from "@/db/consultas";
import { NOMBRE_ESCALA, NOMBRE_ESTADO } from "@/lib/etiquetas";
import { soles } from "@/lib/precios";

export function Insignia({ estado, stock }: { estado: Tarjeta["estado"]; stock: number }) {
  if (estado === "en_stock" && stock > 0 && stock <= 3) {
    return <span className="insignia ultimas">{stock === 1 ? "¡Última unidad!" : `¡Últimas ${stock}!`}</span>;
  }
  return <span className={`insignia ${estado}`}>{NOMBRE_ESTADO[estado]}</span>;
}

export function TarjetaProducto({ p }: { p: Tarjeta }) {
  return (
    <Link href={`/p/${p.slug}`} className={`tarjeta ${p.estado}`}>
      <div className="tarjeta-img">
        {p.imagen ? <img src={p.imagen.ruta} alt="" loading="lazy" width={400} height={500} /> : null}
        <Insignia estado={p.estado} stock={p.stock} />
        {p.edicionLimitada ? <span className="insignia edicion">{p.edicionLimitada} uds.</span> : null}
      </div>
      <div className="tarjeta-cuerpo">
        <span className="tarjeta-franquicia">{p.franquicia}</span>
        <h3 className="tarjeta-nombre">{p.nombre}</h3>
        <span className="tarjeta-precio">{soles(p.precioCentimos)}</span>
        <span className="tarjeta-detalle">
          {p.escala === "sin_escala" ? "Sin escala" : `Escala ${NOMBRE_ESCALA[p.escala]}`}
          {p.estado === "preventa" && p.adelantoCentimos ? ` · Reserva con ${soles(p.adelantoCentimos)}` : ""}
        </span>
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
