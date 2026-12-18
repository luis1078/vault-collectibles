import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Vault Collectibles · Figuras de colección (demo)", template: "%s · Vault Collectibles" },
  description:
    "Tienda de demostración de figuras coleccionables de gama alta: estatuas, figuras 1/6 y preventas. Marca y productos ficticios.",
  // es una demo: que no aparezca en buscadores hasta que sea una tienda real (Fase 4)
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0e0d0b" };

function Logo() {
  return (
    <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">
      <rect x="3" y="3" width="34" height="34" rx="7" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="20" cy="20" r="9" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <path d="M20 11v4M20 25v4M11 20h4M25 20h4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="20" cy="20" r="2.5" fill="currentColor" />
    </svg>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-PE">
      <body>
        <a className="saltar" href="#contenido">
          Saltar al contenido
        </a>
        <p className="aviso-demo" role="note">
          <strong>Tienda de demostración.</strong> La marca, los productos y los precios son ficticios: aquí no se vende nada.
        </p>
        <header className="cabecera">
          <div className="contenedor cabecera-fila">
            <Link href="/" className="marca" aria-label="Vault Collectibles, inicio">
              <Logo />
              <span>
                VAULT <small>COLLECTIBLES</small>
              </span>
            </Link>
            <nav aria-label="Principal" className="nav">
              <Link href="/catalogo">Catálogo</Link>
              <Link href="/catalogo?estado=preventa">Preventas</Link>
              <Link href="/catalogo?estado=en_stock">En stock</Link>
            </nav>
            <form action="/catalogo" className="buscar" role="search">
              <label htmlFor="buscar-q" className="solo-lectores">
                Buscar figuras
              </label>
              <input id="buscar-q" name="q" type="search" placeholder="Buscar figuras…" maxLength={80} />
            </form>
          </div>
        </header>
        <main id="contenido">{children}</main>
        <footer className="pie">
          <div className="contenedor pie-fila">
            <p>
              Vault Collectibles es un proyecto de portafolio de{" "}
              <a href="https://nobodi.dev">Luis Florencio</a>. Ilustraciones generadas por código; ningún producto es real.
            </p>
            <p>
              <Link href="/admin">Administración</Link>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
