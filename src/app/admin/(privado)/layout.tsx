import Link from "next/link";
import { exigirAdmin } from "@/lib/auth";
import { cerrarSesion } from "../acciones";

export const dynamic = "force-dynamic";

export default async function LayoutAdmin({ children }: { children: React.ReactNode }) {
  await exigirAdmin();
  return (
    <div className="contenedor admin">
      <nav className="chips" aria-label="Administración" style={{ marginBottom: "1.5rem" }}>
        <Link className="chip" href="/admin">
          Productos
        </Link>
        <Link className="chip" href="/admin/pedidos">
          Pedidos
        </Link>
        <Link className="chip" href="/admin/productos/nuevo">
          + Nuevo producto
        </Link>
        <Link className="chip" href="/">
          Ver tienda
        </Link>
        <form action={cerrarSesion}>
          <button className="chip" type="submit" style={{ cursor: "pointer" }}>
            Cerrar sesión
          </button>
        </form>
      </nav>
      {children}
    </div>
  );
}
