"use client";

import { borrarProducto } from "@/app/admin/acciones";

export function BotonBorrar({ id, nombre }: { id: number; nombre: string }) {
  return (
    <form
      action={borrarProducto}
      onSubmit={(e) => {
        if (!confirm(`¿Borrar “${nombre}” y sus imágenes? No se puede deshacer.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="boton peligro chico" type="submit">
        Borrar producto
      </button>
    </form>
  );
}
