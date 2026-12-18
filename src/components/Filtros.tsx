"use client";

import Form from "next/form";
import Link from "next/link";
import { useRef } from "react";
import { ESCALAS } from "@/lib/constantes";
import { NOMBRE_ESCALA, NOMBRE_ESTADO } from "@/lib/etiquetas";
import { ESTADOS_PUBLICOS, ORDENES, type Filtros as TFiltros } from "@/lib/filtros";

type Props = {
  filtros: TFiltros;
  franquicias: { nombre: string; slug: string; total: number }[];
  idPrefijo: string;
};

/** Filtros del catálogo: un formulario GET normal (funciona sin JavaScript) que se envía solo al cambiar algo. */
export function Filtros({ filtros, franquicias, idPrefijo }: Props) {
  const form = useRef<HTMLFormElement>(null);
  const enviar = () => form.current?.requestSubmit();

  return (
    <Form action="/catalogo" ref={form} className="filtros" aria-label="Filtros del catálogo">
      {filtros.q ? <input type="hidden" name="q" value={filtros.q} /> : null}

      <fieldset>
        <legend>Disponibilidad</legend>
        <label>
          <input type="radio" name="estado" value="" defaultChecked={!filtros.estado} onChange={enviar} /> Todas
        </label>
        {ESTADOS_PUBLICOS.map((e) => (
          <label key={e}>
            <input type="radio" name="estado" value={e} defaultChecked={filtros.estado === e} onChange={enviar} />{" "}
            {NOMBRE_ESTADO[e]}
          </label>
        ))}
      </fieldset>

      <fieldset>
        <legend>Franquicia</legend>
        {franquicias.map((f) => (
          <label key={f.slug}>
            <input
              type="checkbox"
              name="franquicia"
              value={f.slug}
              defaultChecked={filtros.franquicias.includes(f.slug)}
              onChange={enviar}
            />
            {f.nombre}
            <span>{f.total}</span>
          </label>
        ))}
      </fieldset>

      <fieldset>
        <legend>Escala</legend>
        {ESCALAS.map((e) => (
          <label key={e}>
            <input type="checkbox" name="escala" value={e} defaultChecked={filtros.escalas.includes(e)} onChange={enviar} />
            {NOMBRE_ESCALA[e]}
          </label>
        ))}
      </fieldset>

      <fieldset>
        <legend>Precio (S/)</legend>
        <div className="rango">
          <label htmlFor={`${idPrefijo}-min`} className="solo-lectores">
            Precio mínimo
          </label>
          <input id={`${idPrefijo}-min`} name="min" type="number" min={0} step={10} placeholder="Mín." defaultValue={filtros.min ?? ""} />
          <label htmlFor={`${idPrefijo}-max`} className="solo-lectores">
            Precio máximo
          </label>
          <input id={`${idPrefijo}-max`} name="max" type="number" min={0} step={10} placeholder="Máx." defaultValue={filtros.max ?? ""} />
        </div>
      </fieldset>

      <fieldset>
        <legend>Ordenar</legend>
        <label htmlFor={`${idPrefijo}-orden`} className="solo-lectores">
          Ordenar por
        </label>
        <select id={`${idPrefijo}-orden`} name="orden" defaultValue={filtros.orden} onChange={enviar}>
          {Object.entries(ORDENES).map(([valor, texto]) => (
            <option key={valor} value={valor}>
              {texto}
            </option>
          ))}
        </select>
      </fieldset>

      <div className="filtros-acciones">
        <button className="boton chico" type="submit">
          Aplicar
        </button>
        <Link className="boton secundario chico" href="/catalogo">
          Limpiar
        </Link>
      </div>
    </Form>
  );
}
