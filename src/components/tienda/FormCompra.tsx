"use client";

import { startTransition, useActionState, useState } from "react";
import { crearPedido } from "@/app/pedido/acciones";
import { soles } from "@/lib/precios";

type Props = { slug: string; reserva: boolean; precio: number; adelanto: number; maximo: number };

export function FormCompra({ slug, reserva, precio, adelanto, maximo }: Props) {
  const [estado, accion, enviando] = useActionState(crearPedido, {});
  const [cantidad, setCantidad] = useState(1);
  const hoy = (reserva ? adelanto : precio) * cantidad;

  return (
    // onSubmit (y no action=) para que React no vacíe lo escrito si vuelve un error
    <form
      className="formulario compra-form"
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        startTransition(() => accion(datos));
      }}
    >
      <input type="hidden" name="slug" value={slug} />
      {estado.error ? (
        <p className="error" role="alert">
          {estado.error}
        </p>
      ) : null}
      <div className="campo">
        <label htmlFor="nombre">Nombre y apellido</label>
        <input id="nombre" name="nombre" required minLength={3} maxLength={80} autoComplete="name" />
      </div>
      <div className="fila-campos">
        <div className="campo">
          <label htmlFor="correo">Correo</label>
          <input id="correo" name="correo" type="email" required maxLength={200} autoComplete="email" />
          <small>Ahí te llega el enlace para seguir tu pedido.</small>
        </div>
        <div className="campo">
          <label htmlFor="celular">Celular</label>
          <input id="celular" name="celular" type="tel" required maxLength={20} autoComplete="tel" placeholder="9XX XXX XXX" />
        </div>
      </div>
      <div className="campo" style={{ maxWidth: 160 }}>
        <label htmlFor="cantidad">Cantidad</label>
        <select id="cantidad" name="cantidad" value={cantidad} onChange={(e) => setCantidad(Number(e.target.value))}>
          {Array.from({ length: maximo }, (_, i) => (
            <option key={i + 1} value={i + 1}>
              {i + 1}
            </option>
          ))}
        </select>
      </div>
      <div className="compra-total">
        <span>{reserva ? "Pagas hoy (adelanto)" : "Total"}</span>
        <strong>{soles(hoy)}</strong>
        {reserva ? <small>Saldo de {soles((precio - adelanto) * cantidad)} cuando llegue a Lima.</small> : null}
      </div>
      <button className="boton acento" type="submit" disabled={enviando}>
        {enviando ? "Creando pedido…" : "Continuar al pago"}
      </button>
    </form>
  );
}
