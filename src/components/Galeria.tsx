"use client";

import { useState } from "react";

type Img = { id: number; ruta: string; alt: string };

export function Galeria({ imagenes, nombre }: { imagenes: Img[]; nombre: string }) {
  const [i, setI] = useState(0);
  if (!imagenes.length) return <div className="galeria-principal" aria-label={`${nombre}: sin imágenes`} />;
  const actual = imagenes[Math.min(i, imagenes.length - 1)];

  const mover = (paso: number) => setI((x) => (x + paso + imagenes.length) % imagenes.length);

  return (
    <div
      className="galeria"
      role="region"
      aria-roledescription="galería"
      aria-label={`Imágenes de ${nombre}`}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") mover(1);
        if (e.key === "ArrowLeft") mover(-1);
      }}
    >
      <div className="galeria-principal">
        <img src={actual.ruta} alt={actual.alt || nombre} width={800} height={1000} />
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
              <img src={img.ruta} alt="" loading="lazy" width={160} height={200} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
