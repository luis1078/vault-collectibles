import type { Metadata } from "next";
import Link from "next/link";
import { listarParaAdmin } from "@/db/consultas";
import { Insignia } from "@/components/TarjetaProducto";
import { NOMBRE_ESCALA } from "@/lib/etiquetas";
import { soles } from "@/lib/precios";
import { urlImagen } from "@/lib/imagenes";

export const metadata: Metadata = { title: "Productos" };

export default async function AdminProductos({ searchParams }: { searchParams: Promise<{ borrado?: string }> }) {
  const [items, { borrado }] = await Promise.all([listarParaAdmin(), searchParams]);
  return (
    <>
      <div className="admin-barra">
        <h1>Productos ({items.length})</h1>
        <Link className="boton" href="/admin/productos/nuevo">
          + Nuevo producto
        </Link>
      </div>
      {borrado ? (
        <p className="ok" role="status" style={{ marginBottom: "1rem" }}>
          Producto borrado.
        </p>
      ) : null}
      <div style={{ overflowX: "auto" }}>
        <table className="tabla">
          <thead>
            <tr>
              <th scope="col">
                <span className="solo-lectores">Imagen</span>
              </th>
              <th scope="col">Nombre</th>
              <th scope="col" className="opcional">
                Franquicia
              </th>
              <th scope="col" className="opcional">
                Escala
              </th>
              <th scope="col">Estado</th>
              <th scope="col" className="num">
                Precio
              </th>
              <th scope="col" className="num opcional">
                Stock
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td>{p.imagen ? <img src={urlImagen(p.imagen.ruta)} alt="" loading="lazy" /> : null}</td>
                <td>
                  <Link href={`/admin/productos/${p.id}`}>{p.nombre}</Link>
                  {p.destacado ? " ★" : ""}
                </td>
                <td className="opcional">{p.franquicia}</td>
                <td className="opcional">{NOMBRE_ESCALA[p.escala]}</td>
                <td>
                  <Insignia estado={p.estado} stock={p.stock} />
                </td>
                <td className="num">{soles(p.precioCentimos)}</td>
                <td className="num opcional">{p.stock}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
