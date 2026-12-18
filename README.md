# Vault Collectibles · tienda de demostración

Tienda online de figuras coleccionables de gama alta (estatuas, figuras 1/6, dioramas), con productos **en stock** y en **preventa** (adelanto + saldo a la llegada). Es un proyecto de portafolio: la marca, las franquicias, los productos y los precios son **ficticios**, y las fotos se generaron con IA (Stable Diffusion en el mismo servidor; no hay fotos ni logos oficiales). Los pagos son **solo de prueba**.

Demo: <https://tienda.nobodi.dev> · Autor: [Luis Florencio](https://nobodi.dev)

## Qué incluye (Fase 1)

- **Catálogo** con filtros por franquicia, escala, disponibilidad (en stock / preventa / agotado) y rango de precio, búsqueda por nombre, orden y paginación. Los filtros viven en la URL: se pueden compartir y funcionan sin JavaScript.
- **Ficha de producto** con galería, especificaciones y, en preventa, el adelanto, el saldo, el cierre de la reserva y la llegada estimada.
- **Botón de WhatsApp** con el mensaje ya escrito según el caso (reservar, pedir o pedir aviso de reposición).
- **Admin** (`/admin`): login, crear / editar / borrar productos, crear franquicias y fabricantes al vuelo, subir, ordenar y quitar imágenes.

## Fase 2: compra, pedidos y lista de espera

- **Compra y reserva en la web** (`/comprar/[slug]`): nombre, correo, celular y cantidad. En stock se paga el total; en preventa, el adelanto. WhatsApp sigue como alternativa.
- **Pasarela solo de prueba**: sin llaves es una *pasarela simulada* (botones "aprobar" / "rechazar", sin datos de tarjeta). Con llaves de integración de **Culqi** (`pk_test_` / `sk_test_`) usa Culqi Checkout v4 y el cargo se hace desde el servidor; las llaves `live` se ignoran a propósito.
- **Página privada del pedido** (`/pedido/PED-XXXXXX?t=…`): línea de tiempo, montos, intentos de pago y el botón para pagar lo pendiente (el saldo, cuando la pieza llega).
- **Estados**: compra `pendiente_pago → pagado → enviado → entregado`; preventa `pendiente_pago → adelanto_pagado → en_produccion → saldo_pendiente → pagado → enviado → entregado`; cualquiera puede terminar en `cancelado`. Cada cambio le manda un correo al cliente.
- **Admin de pedidos** (`/admin/pedidos`): filtro por estado, detalle con los pagos y botones solo para los cambios válidos.
- **Lista de espera**: "Avísame" en los agotados. Cuando el producto vuelve a "en stock" (desde el admin o porque se canceló una compra), se avisa una sola vez a cada correo, con enlace para darse de baja.
- **Correos**: con `RESEND_API_KEY` salen por Resend; si no, los atrapa el buzón de pruebas **Mailpit** (`http://localhost:8025`) y no le llegan a nadie. Tope diario configurable (`CORREO_TOPE_DIARIO`, 80 por defecto).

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
- **Pagos sin cobro doble ni sobreventa**: el pago corre en una transacción con el pedido bloqueado (`SELECT … FOR UPDATE`) y, en una compra, el stock se descuenta con un `UPDATE … WHERE stock >= cantidad` dentro de la misma transacción. Si la pasarela rechaza, el descuento se deshace y el intento queda anotado. El pedido copia nombre y precios del producto: editar el producto después no cambia pedidos viejos.
- **Enlaces privados**: el pedido solo se ve con su token aleatorio (comparado en tiempo constante). Límites por IP para crear pedidos, pagar y anotarse en la lista de espera.
- **Demo honesta**: aviso fijo de "tienda de demostración" y `noindex` hasta que la tienda sea real.

## Estructura

```
src/
├─ app/                    rutas (portada, /catalogo, /p/[slug], /comprar, /pedido, /baja, /admin, /arte, /media)
├─ components/             tarjetas, filtros, galería y formularios del admin
├─ db/                     esquema, consultas, migraciones al arrancar y semilla
└─ lib/                    precios, pedidos, pasarela, correo, WhatsApp, sesión, imágenes
drizzle/                   migraciones SQL (generadas con drizzle-kit)
semilla/productos.json     24 productos ficticios
scripts/                   configurar.sh (crea el .env), hash-clave.mjs y probar-fase2.sh (prueba de punta a punta)
```

## Cómo levantarla

Requisitos: Docker con Compose. La red `homelab_default` es la del proxy (Caddy); si no la tienes, quita `homelab` de `networks` en `docker-compose.yml`.

```bash
bash scripts/configurar.sh                     # crea .env: claves aleatorias, usuario y contraseña del admin, WhatsApp
docker compose --profile tienda up -d --build  # la primera vez aplica las migraciones y carga la semilla
```

La tienda queda en `http://localhost:3100`, el admin en `/admin` y el buzón de pruebas en `http://localhost:8025`.

Opcional en `.env`: `CULQI_PUBLICA` / `CULQI_SECRETA` (llaves de **integración** de Culqi) y `RESEND_API_KEY` (+ `CORREO_DE` con un dominio verificado en Resend). Después: `docker compose --profile tienda up -d tienda`.

Prueba de punta a punta (preventa completa, carrera por el último stock, lista de espera): `bash scripts/probar-fase2.sh`. Usa correos `@example.com`, que van al buzón de pruebas, y borra lo que crea.

Al cambiar el esquema (`src/db/schema.ts`): `npm run db:generar` crea la migración nueva en `drizzle/` y la app la aplica sola al arrancar.

## Próximas fases

1. ~~Catálogo, ficha, preventa, WhatsApp y admin~~ ✅
2. ~~Pasarela en modo prueba (Culqi), estados del pedido y lista de espera con aviso por correo~~ ✅
3. Asistente de compras con un modelo local (Ollama) que consulte el catálogo y los pedidos.
4. SEO (sitemap, datos estructurados `Product`), Lighthouse, carga masiva desde Excel y dashboard de ventas.
