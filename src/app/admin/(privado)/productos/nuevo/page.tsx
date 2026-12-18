import type { Metadata } from "next";
import { opcionesFormulario } from "@/db/consultas";
import { FormProducto } from "@/components/admin/FormProducto";

export const metadata: Metadata = { title: "Nuevo producto" };

export default async function NuevoProducto() {
  const { franquicias, fabricantes } = await opcionesFormulario();
  return (
    <>
      <div className="admin-barra">
        <h1>Nuevo producto</h1>
      </div>
      <p style={{ color: "var(--tenue)", marginTop: 0 }}>Las imágenes se agregan después de crearlo.</p>
      <FormProducto franquicias={franquicias} fabricantes={fabricantes} />
    </>
  );
}
