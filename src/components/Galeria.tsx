"use client";

import { useState } from "react";
import type React from "react";
import { urlImagen } from "@/lib/imagenes";

type Img = { id: number; ruta: string; alt: string };

export function Galeria({ imagenes, nombre, nota = false, fondo }: { imagenes: Img[]; nombre: string; nota?: boolean; fondo?: string }) {
  const [i, setI] = useState(0);
  if (!imagenes.length) return <div className="galeria-principal" aria-label={`${nombre}: sin imágenes`} />;
  const actual = imagenes[Math.min(i, imagenes.length - 1)];

  const mover = (paso: number) => setI((x) => (x + paso + imagenes.length) % imagenes.length);

  return (
    <div
      className={imagenes.length > 1 ? "galeria" : "galeria sola"}
      role="region"
      aria-roledescription="galería"
      aria-label={`Imágenes de ${nombre}`}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") mover(1);
        if (e.key === "ArrowLeft") mover(-1);
      }}
    >
      <div className="galeria-principal con-fondo" style={fondo ? ({ "--fondo-foto": fondo } as React.CSSProperties) : undefined}>
        <img src={urlImagen(actual.ruta)} alt={actual.alt || nombre} width={800} height={1000} />
      </div>
      {imagenes.length > 1 ? (
        <div className="galeria-miniaturas">
          {imagenes.map((img, n) => (
            <button
              key={img.id}
              type="button"
              aria-current={n === i}
              aria-label={`Ver imagen ${n + 1} de ${imagenes.length}`}
              onClick={() => setI(n)}
            >
              <img src={urlImagen(img.ruta)} alt="" loading="lazy" width={160} height={200} style={fondo ? { background: fondo } : undefined} />
            </button>
          ))}
        </div>
      ) : null}
      {nota ? <p className="galeria-nota">Imágenes referenciales del prototipo sin pintar.</p> : null}
    </div>
  );
}
