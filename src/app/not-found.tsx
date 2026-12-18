import Link from "next/link";

export default function NoEncontrado() {
  return (
    <div className="contenedor seccion">
      <div className="vacio">
        <h1>Esta pieza no está en la bóveda</h1>
        <p>Puede que se haya retirado del catálogo o que el enlace esté mal escrito.</p>
        <Link className="boton" href="/catalogo">
          Ir al catálogo
        </Link>
      </div>
    </div>
  );
}
