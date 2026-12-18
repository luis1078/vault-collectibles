import Link from "next/link";
import { destacados, franquiciasConConteo, preventasPorCerrar } from "@/db/consultas";
import { Rejilla } from "@/components/TarjetaProducto";

export const dynamic = "force-dynamic";

export default async function Portada() {
  const [top, preventas, franquicias] = await Promise.all([destacados(8), preventasPorCerrar(4), franquiciasConConteo()]);
  const portada = top[0]?.imagen?.ruta ?? preventas[0]?.imagen?.ruta;

  return (
    <>
      <section className="hero">
        <div className="contenedor hero-fila">
          <div>
            <h1>
              Piezas de colección para quienes <em>no se conforman</em>.
            </h1>
            <p>
              Estatuas de resina numeradas, figuras 1/6 articuladas y dioramas de edición limitada. Reserva en preventa con
              un adelanto y paga el saldo cuando llega a Lima.
            </p>
            <div className="hero-acciones">
              <Link className="boton" href="/catalogo">
                Ver catálogo
              </Link>
              <Link className="boton secundario" href="/catalogo?estado=preventa">
                Preventas abiertas
              </Link>
            </div>
          </div>
          {portada ? (
            <div className="hero-arte">
              <img src={portada} alt="" width={800} height={1000} />
            </div>
          ) : null}
        </div>
      </section>

      {preventas.length ? (
        <section className="seccion contenedor" aria-labelledby="t-preventas">
          <div className="seccion-titulo">
            <h2 id="t-preventas">Preventas que cierran pronto</h2>
            <Link href="/catalogo?estado=preventa">Ver todas →</Link>
          </div>
          <Rejilla items={preventas} />
        </section>
      ) : null}

      <section className="seccion contenedor" aria-labelledby="t-preventa-como">
        <div className="seccion-titulo">
          <h2 id="t-preventa-como">Cómo funciona la preventa</h2>
        </div>
        <ol className="pasos">
          <li>
            <h3>Reservas con un adelanto</h3>
            <p>Separas tu pieza antes de que se fabrique, con un adelanto fijo que ves en cada ficha.</p>
          </li>
          <li>
            <h3>Seguimos el envío</h3>
            <p>Te avisamos cuando sale de fábrica, pasa por aduana y llega a nuestro almacén.</p>
          </li>
          <li>
            <h3>Pagas el saldo y es tuya</h3>
            <p>Completas el saldo a la llegada y la recoges o te la enviamos bien embalada.</p>
          </li>
        </ol>
      </section>

      {top.length ? (
        <section className="seccion contenedor" aria-labelledby="t-destacados">
          <div className="seccion-titulo">
            <h2 id="t-destacados">Destacados</h2>
            <Link href="/catalogo">Catálogo completo →</Link>
          </div>
          <Rejilla items={top} />
        </section>
      ) : null}

      <section className="seccion contenedor" aria-labelledby="t-franquicias">
        <div className="seccion-titulo">
          <h2 id="t-franquicias">Explora por franquicia</h2>
        </div>
        <div className="chips">
          {franquicias.map((f) => (
            <Link key={f.slug} className="chip" href={`/catalogo?franquicia=${f.slug}`}>
              {f.nombre}
              <span>{f.total}</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
