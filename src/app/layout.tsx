import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import Link from "next/link";
import { franquiciasConConteo } from "@/db/consultas";
import "./globals.css";

// Next descarga la fuente al compilar y la sirve desde la propia tienda (no se pide a Google al navegar).
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--fuente", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Vault Collectibles · Estatuas y figuras de colección (demo)", template: "%s · Vault Collectibles" },
  description:
    "Tienda de demostración de estatuas, figuras 1/6 y dioramas de edición limitada, en stock y en preventa. Marca y productos ficticios.",
  // es una demo: que no aparezca en buscadores hasta que sea una tienda real (Fase 4)
  robots: { index: false, follow: false },
};

// la cabecera lista las franquicias desde la base: nada se prerenderiza al compilar
export const dynamic = "force-dynamic";

export const viewport: Viewport = { themeColor: "#f3f1ec" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const franquicias = await franquiciasConConteo();
  return (
    <html lang="es-PE" className={archivo.variable}>
      <body>
        <a className="saltar" href="#contenido">
          Saltar al contenido
        </a>
        <p className="aviso-demo" role="note">
          Tienda de demostración: la marca, los productos y los precios son ficticios. No se vende nada.
        </p>
        <header className="cabecera">
          <div className="contenedor cabecera-fila">
            <Link href="/" className="marca" aria-label="Vault Collectibles, inicio">
              VAULT<span>COLLECTIBLES</span>
            </Link>
            <nav aria-label="Principal" className="nav">
              <Link href="/catalogo">Catálogo</Link>
              <Link href="/catalogo?estado=preventa">Preventas</Link>
              <Link href="/catalogo?estado=en_stock">En stock</Link>
              <Link href="/catalogo?orden=nuevos">Novedades</Link>
            </nav>
            <form action="/catalogo" className="buscar" role="search">
              <label htmlFor="buscar-q" className="solo-lectores">
                Buscar en el catálogo
              </label>
              <input id="buscar-q" name="q" type="search" placeholder="Buscar figura, personaje…" maxLength={80} />
            </form>
          </div>
          <nav className="franquicias-barra" aria-label="Franquicias">
            <div className="contenedor franquicias-fila">
              {franquicias.map((f) => (
                <Link key={f.slug} href={`/catalogo?franquicia=${f.slug}`}>
                  {f.nombre}
                </Link>
              ))}
            </div>
          </nav>
        </header>
        <main id="contenido">{children}</main>
        <footer className="pie">
          <div className="contenedor pie-columnas">
            <div>
              <p className="marca marca-pie">
                VAULT<span>COLLECTIBLES</span>
              </p>
              <p>
                Proyecto de portafolio de <a href="https://nobodi.dev">Luis Florencio</a>. Las imágenes son prototipos
                dibujados por código; ningún producto es real.
              </p>
            </div>
            <div>
              <h2>Tienda</h2>
              <ul>
                <li>
                  <Link href="/catalogo?estado=preventa">Preventas abiertas</Link>
                </li>
                <li>
                  <Link href="/catalogo?estado=en_stock">Entrega inmediata</Link>
                </li>
                <li>
                  <Link href="/catalogo?escala=1%2F4">Estatuas 1/4</Link>
                </li>
                <li>
                  <Link href="/catalogo?escala=1%2F6">Figuras 1/6</Link>
                </li>
              </ul>
            </div>
            <div>
              <h2>Preventa</h2>
              <ul>
                <li>Reserva con un adelanto fijo</li>
                <li>Saldo al llegar a Lima</li>
                <li>Fechas según el fabricante</li>
              </ul>
            </div>
            <div>
              <h2>Equipo</h2>
              <ul>
                <li>
                  <Link href="/admin">Administración</Link>
                </li>
              </ul>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
