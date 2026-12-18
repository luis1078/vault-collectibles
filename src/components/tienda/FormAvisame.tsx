"use client";

import { startTransition, useActionState } from "react";
import { unirseListaEspera } from "@/app/pedido/acciones";

export function FormAvisame({ slug }: { slug: string }) {
  const [estado, accion, enviando] = useActionState(unirseListaEspera, {});
  if (estado.ok)
    return (
      <p className="ok" role="status">
        {estado.ok}
      </p>
    );
  return (
    <form
      className="avisame"
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        startTransition(() => accion(datos));
      }}
    >
      <input type="hidden" name="slug" value={slug} />
      <label htmlFor="avisame-correo">Avísame cuando vuelva</label>
      <div className="avisame-fila">
        <input id="avisame-correo" name="correo" type="email" required maxLength={200} placeholder="tu@correo.com" autoComplete="email" />
        <button className="boton acento" type="submit" disabled={enviando}>
          {enviando ? "…" : "Avísame"}
        </button>
      </div>
      {estado.error ? (
        <p className="error" role="alert">
          {estado.error}
        </p>
      ) : (
        <small>Un solo correo cuando haya stock. Te puedes dar de baja desde ese correo.</small>
      )}
    </form>
  );
}
