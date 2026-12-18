"use client";

import { startTransition, useActionState, useState } from "react";
import { guardarProducto } from "@/app/admin/acciones";
import type { Fabricante, Franquicia, Producto } from "@/db/schema";
import { ESCALAS, ESTADOS, type Estado } from "@/lib/constantes";
import { NOMBRE_ESCALA, NOMBRE_ESTADO } from "@/lib/etiquetas";
import { aTexto } from "@/lib/precios";

type Props = {
  producto?: Producto;
  franquicias: Franquicia[];
  fabricantes: Fabricante[];
  guardado?: boolean;
};

export function FormProducto({ producto: p, franquicias, fabricantes, guardado }: Props) {
  const [estado, accion, enviando] = useActionState(guardarProducto, {});
  const [tipo, setTipo] = useState<Estado>(p?.estado ?? "borrador");

  return (
    // onSubmit (y no action=) para que React no vacíe el formulario: si hay un error, lo escrito se queda
    <form
      className="formulario"
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        startTransition(() => accion(datos));
      }}
    >
      {p ? <input type="hidden" name="id" value={p.id} /> : null}
      {estado.error ? (
        <p className="error" role="alert">
          {estado.error}
        </p>
      ) : guardado ? (
        <p className="ok" role="status">
          Cambios guardados.
        </p>
      ) : null}

      <div className="fila-campos">
        <div className="campo">
          <label htmlFor="nombre">Nombre *</label>
          <input id="nombre" name="nombre" required minLength={3} maxLength={120} defaultValue={p?.nombre} />
        </div>
        <div className="campo">
          <label htmlFor="slug">Slug (dirección)</label>
          <input id="slug" name="slug" maxLength={80} defaultValue={p?.slug} placeholder="se genera del nombre" />
          <small>Aparece en /p/…. Cambiarlo rompe los enlaces ya compartidos.</small>
        </div>
      </div>

      <div className="fila-campos">
        <div className="campo">
          <label htmlFor="franquiciaId">Franquicia *</label>
          <select id="franquiciaId" name="franquiciaId" defaultValue={p?.franquiciaId ?? ""}>
            <option value="">—</option>
            {franquicias.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nombre}
              </option>
            ))}
          </select>
          <input name="franquiciaNueva" placeholder="…o escribe una nueva" maxLength={60} aria-label="Franquicia nueva" />
        </div>
        <div className="campo">
          <label htmlFor="fabricanteId">Fabricante *</label>
          <select id="fabricanteId" name="fabricanteId" defaultValue={p?.fabricanteId ?? ""}>
            <option value="">—</option>
            {fabricantes.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nombre}
              </option>
            ))}
          </select>
          <input name="fabricanteNuevo" placeholder="…o escribe uno nuevo" maxLength={60} aria-label="Fabricante nuevo" />
        </div>
      </div>

      <div className="fila-campos">
        <div className="campo">
          <label htmlFor="escala">Escala *</label>
          <select id="escala" name="escala" defaultValue={p?.escala ?? "1/6"}>
            {ESCALAS.map((e) => (
              <option key={e} value={e}>
                {NOMBRE_ESCALA[e]}
              </option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="altoCm">Alto (cm)</label>
          <input id="altoCm" name="altoCm" inputMode="numeric" pattern="\d*" defaultValue={p?.altoCm ?? ""} />
        </div>
        <div className="campo">
          <label htmlFor="edicionLimitada">Edición limitada (unidades)</label>
          <input
            id="edicionLimitada"
            name="edicionLimitada"
            inputMode="numeric"
            pattern="\d*"
            defaultValue={p?.edicionLimitada ?? ""}
            placeholder="vacío = regular"
          />
        </div>
      </div>

      <div className="campo">
        <label htmlFor="material">Material</label>
        <input id="material" name="material" maxLength={120} defaultValue={p?.material ?? ""} />
      </div>

      <div className="campo">
        <label htmlFor="descripcion">Descripción</label>
        <textarea id="descripcion" name="descripcion" maxLength={4000} defaultValue={p?.descripcion ?? ""} />
      </div>

      <fieldset className="grupo">
        <legend>Venta</legend>
        <div className="fila-campos">
          <div className="campo">
            <label htmlFor="estado">Estado *</label>
            <select id="estado" name="estado" value={tipo} onChange={(e) => setTipo(e.target.value as Estado)}>
              {ESTADOS.map((e) => (
                <option key={e} value={e}>
                  {NOMBRE_ESTADO[e]}
                </option>
              ))}
            </select>
            <small>“Borrador” no se muestra en la tienda.</small>
          </div>
          <div className="campo">
            <label htmlFor="precio">Precio total (S/) *</label>
            <input id="precio" name="precio" inputMode="decimal" required defaultValue={aTexto(p?.precioCentimos)} placeholder="1290.00" />
          </div>
          <div className="campo">
            <label htmlFor="stock">Stock (unidades)</label>
            <input id="stock" name="stock" inputMode="numeric" pattern="\d*" defaultValue={p?.stock ?? 0} />
          </div>
        </div>
        <label className="marcar">
          <input type="checkbox" name="destacado" defaultChecked={p?.destacado ?? false} /> Destacar en la portada
        </label>
      </fieldset>

      {tipo === "preventa" ? (
        <fieldset className="grupo preventa">
          <legend>Preventa</legend>
          <div className="fila-campos">
            <div className="campo">
              <label htmlFor="adelanto">Adelanto (S/) *</label>
              <input id="adelanto" name="adelanto" inputMode="decimal" required defaultValue={aTexto(p?.adelantoCentimos)} />
              <small>El saldo (precio − adelanto) se calcula solo.</small>
            </div>
            <div className="campo">
              <label htmlFor="reservaHasta">Reserva abierta hasta</label>
              <input id="reservaHasta" name="reservaHasta" type="date" defaultValue={p?.reservaHasta ?? ""} />
            </div>
            <div className="campo">
              <label htmlFor="llegadaEstimada">Llegada estimada</label>
              <input id="llegadaEstimada" name="llegadaEstimada" maxLength={60} defaultValue={p?.llegadaEstimada ?? ""} placeholder="T3 2027" />
            </div>
          </div>
        </fieldset>
      ) : null}

      <div>
        <button className="boton" type="submit" disabled={enviando}>
          {enviando ? "Guardando…" : p ? "Guardar cambios" : "Crear producto"}
        </button>
      </div>
    </form>
  );
}
