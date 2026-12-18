import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { opcionesFormulario, productoPorId } from "@/db/consultas";
import { BotonBorrar } from "@/components/admin/BotonBorrar";
import { FormProducto } from "@/components/admin/FormProducto";
import { Fotos } from "@/components/admin/Fotos";

export const metadata: Metadata = { title: "Editar producto" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ guardado?: string }> };

export default async function EditarProducto({ params, searchParams }: Props) {
  const { id } = await params;
  const { guardado } = await searchParams;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const [p, { franquicias, fabricantes }] = await Promise.all([productoPorId(Number(id)), opcionesFormulario()]);
  if (!p) notFound();

  return (
    <>
      <div className="admin-barra">
        <h1>{p.nombre}</h1>
        {p.estado !== "borrador" ? (
          <Link className="boton secundario chico" href={`/p/${p.slug}`} target="_blank">
            Ver en la tienda ↗
          </Link>
        ) : null}
        <BotonBorrar id={p.id} nombre={p.nombre} />
      </div>
      <div style={{ display: "grid", gap: "2rem" }}>
        <Fotos productoId={p.id} imagenes={p.imagenes} />
        <FormProducto key={p.actualizadoEn.toISOString()} producto={p} franquicias={franquicias} fabricantes={fabricantes} guardado={!!guardado} />
      </div>
    </>
  );
}
