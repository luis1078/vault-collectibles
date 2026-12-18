"use client";

import { useActionState } from "react";
import { borrarImagen, moverImagen, subirImagen } from "@/app/admin/acciones";
import type { Imagen } from "@/db/schema";
import { urlImagen } from "@/lib/imagenes";

export function Fotos({ productoId, imagenes }: { productoId: number; imagenes: Imagen[] }) {
  const [estado, accion, enviando] = useActionState(subirImagen, {});

  return (
    <section className="grupo" aria-labelledby="t-fotos">
      <h2 id="t-fotos" style={{ margin: 0, fontSize: "1.2rem" }}>
        Imágenes ({imagenes.length})
      </h2>
      {imagenes.length ? (
        <div className="fotos">
          {imagenes.map((img, i) => (
            <div className="foto" key={img.id}>
              <img src={urlImagen(img.ruta)} alt={img.alt} loading="lazy" />
              <div className="foto-acciones">
                <form action={moverImagen}>
                  <input type="hidden" name="id" value={img.id} />
                  <input type="hidden" name="dir" value="antes" />
                  <button className="boton secundario chico" type="submit" disabled={i === 0} aria-label="Mover antes">
                    ←
                  </button>
                </form>
                <form action={moverImagen}>
                  <input type="hidden" name="id" value={img.id} />
                  <input type="hidden" name="dir" value="despues" />
                  <button
                    className="boton secundario chico"
                    type="submit"
                    disabled={i === imagenes.length - 1}
                    aria-label="Mover después"
                  >
                    →
                  </button>
                </form>
                <form
                  action={borrarImagen}
                  onSubmit={(e) => {
                    if (!confirm("¿Quitar esta imagen?")) e.preventDefault();
                  }}
                >
                  <input type="hidden" name="id" value={img.id} />
                  <button className="boton peligro chico" type="submit">
                    Quitar
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p style={{ color: "var(--tenue)", margin: 0 }}>Todavía no tiene imágenes.</p>
      )}

      {/* React 19 vacía el formulario solo después de enviarlo */}
      <form action={accion} className="fila-campos"
        style={{ alignItems: "end" }}
      >
        <input type="hidden" name="productoId" value={productoId} />
        <div className="campo">
          <label htmlFor="archivo">Nueva imagen (JPG, PNG o WebP, máx. 5 MB)</label>
          <input id="archivo" name="archivo" type="file" accept="image/jpeg,image/png,image/webp" required />
        </div>
        <div className="campo">
          <label htmlFor="alt">Descripción de la imagen</label>
          <input id="alt" name="alt" maxLength={160} placeholder="Vista frontal con la base iluminada" />
        </div>
        <div>
          <button className="boton chico" type="submit" disabled={enviando}>
            {enviando ? "Subiendo…" : "Subir imagen"}
          </button>
        </div>
      </form>
      {estado.error ? (
        <p className="error" role="alert">
          {estado.error}
        </p>
      ) : estado.ok ? (
        <p className="ok" role="status">
          {estado.ok}
        </p>
      ) : null}
    </section>
  );
}
