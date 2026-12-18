# Vault Collectibles · tienda de demostración

Tienda online de figuras coleccionables de gama alta (estatuas, figuras 1/6, dioramas), con productos **en stock** y en **preventa** (adelanto + saldo a la llegada). Es un proyecto de portafolio: la marca, las franquicias, los productos y los precios son **ficticios**, y las imágenes son ilustraciones generadas por código (no hay fotos ni logos oficiales).

Demo: <https://tienda.nobodi.dev> · Autor: [Luis Florencio](https://nobodi.dev)

## Qué incluye (Fase 1)

- **Catálogo** con filtros por franquicia, escala, disponibilidad (en stock / preventa / agotado) y rango de precio, búsqueda por nombre, orden y paginación. Los filtros viven en la URL: se pueden compartir y funcionan sin JavaScript.
- **Ficha de producto** con galería, especificaciones y, en preventa, el adelanto, el saldo, el cierre de la reserva y la llegada estimada.
- **Botón de WhatsApp** con el mensaje ya escrito según el caso (reservar, pedir o pedir aviso de reposición).
- **Admin** (`/admin`): login, crear / editar / borrar productos, crear franquicias y fabricantes al vuelo, subir, ordenar y quitar imágenes.

## Stack

| Capa | Elección | Por qué |
|---|---|---|
| Web y backend | **Next.js 16** (App Router, Server Components, Server Actions) + **TypeScript** | Un solo servicio: las páginas se renderizan en el servidor (listo para SEO) y el admin no necesita una API aparte. |
| Base de datos | **PostgreSQL 16** + **Drizzle ORM** | Migraciones SQL versionadas en `drizzle/`, tipos generados desde el esquema. |
| Diseño | Fondo claro, Archivo (condensada en títulos), etiquetas rectangulares | Referencias: tiendas reales de estatuas (Sideshow, Prime 1). Las imágenes son "prototipos sin pintar" dibujados en SVG. |
| Despliegue | **Docker Compose** en un servidor casero (Ubuntu) | Detrás de Caddy y un Cloudflare Tunnel. |

### Decisiones

- **Dinero en céntimos (enteros)**: `precio_centimos`, `adelanto_centimos`. El saldo se calcula, no se guarda. Una restricción `CHECK` impide guardar una preventa sin adelanto o con un adelanto mayor o igual al precio.
- **Imágenes subidas**: se valida el formato por los primeros bytes (JPG/PNG/WebP, no SVG), se guardan con un nombre aleatorio y se sirven con caché inmutable.
- **Admin sin tabla de usuarios**: un solo administrador; el hash scrypt de su contraseña va en `.env` y la sesión es una cookie `httpOnly` firmada con HMAC (8 h). Hay un límite de 5 intentos de login cada 15 minutos por IP.
- **Demo honesta**: aviso fijo de "tienda de demostración" y `noindex` hasta que la tienda sea real.

## Estructura

```
src/
├─ app/                    rutas (portada, /catalogo, /p/[slug], /admin, /arte, /media)
├─ components/             tarjetas, filtros, galería y formularios del admin
├─ db/                     esquema, consultas, migraciones al arrancar y semilla
└─ lib/                    precios, WhatsApp, sesión, imágenes, ilustraciones SVG
drizzle/                   migraciones SQL (generadas con drizzle-kit)
semilla/productos.json     24 productos ficticios
scripts/                   configurar.sh (crea el .env) y hash-clave.mjs
```

## Cómo levantarla

Requisitos: Docker con Compose. La red `homelab_default` es la del proxy (Caddy); si no la tienes, quita `homelab` de `networks` en `docker-compose.yml`.

```bash
bash scripts/configurar.sh                     # crea .env: claves aleatorias, usuario y contraseña del admin, WhatsApp
docker compose --profile tienda up -d --build  # la primera vez aplica las migraciones y carga la semilla
```

La tienda queda en `http://localhost:3100`, y el admin en `/admin`.

Al cambiar el esquema (`src/db/schema.ts`): `npm run db:generar` crea la migración nueva en `drizzle/` y la app la aplica sola al arrancar.

## Próximas fases

1. ~~Catálogo, ficha, preventa, WhatsApp y admin~~ ✅
2. Pasarela de pago en modo prueba (Culqi o Mercado Pago), estados del pedido (confirmado, en tránsito, en aduana, listo) y lista de espera con aviso por correo.
3. Asistente de compras con un modelo local (Ollama) que consulte el catálogo y los pedidos.
4. SEO (sitemap, datos estructurados `Product`), Lighthouse, carga masiva desde Excel y dashboard de ventas.
