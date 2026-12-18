import type { Metadata } from "next";
import Link from "next/link";
import { darDeBaja } from "@/app/pedido/acciones";

export const metadata: Metadata = { title: "Lista de espera", robots: { index: false } };

// El enlace del correo solo muestra el botón: así un antivirus que "visita" los enlaces no da de baja a nadie.
export default async function Baja({ searchParams }: { searchParams: Promise<{ t?: string; hecho?: string }> }) {
  const { t, hecho } = await searchParams;
  return (
    <div className="contenedor pedido">
      <h1>Lista de espera</h1>
      {hecho ? (
        <p className="ok" role="status">
          Listo: ya no te escribiremos por esa pieza.
        </p>
      ) : t ? (
        <form action={darDeBaja}>
          <input type="hidden" name="t" value={t} />
          <p>¿Quieres salir de la lista de espera de esta pieza?</p>
          <button className="boton" type="submit">
            Sí, darme de baja
          </button>
        </form>
      ) : (
        <p>El enlace no es válido.</p>
      )}
      <p style={{ marginTop: "1.5rem" }}>
        <Link href="/catalogo">Volver al catálogo</Link>
      </p>
    </div>
  );
}
