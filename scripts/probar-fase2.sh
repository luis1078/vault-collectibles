#!/usr/bin/env bash
# Corre scripts/probar-fase2.ts contra la base de la tienda (tiene que estar prendida).
# Los correos de prueba van al buzón Mailpit (http://IP:8025), nunca a Resend.
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; . ./.env; set +a
docker run --rm --user 1000:1000 --memory 1g --network tienda_interna -v "$PWD:/app" -w /app \
  -e HOME=/tmp -e npm_config_cache=/tmp/npm \
  -e DATABASE_URL="postgres://tienda:${DB_PASSWORD}@tienda-db:5432/tienda" \
  -e MAILPIT_URL=http://tienda-correo:8025 -e RESEND_API_KEY= -e CULQI_PUBLICA= -e CULQI_SECRETA= \
  -e URL_BASE="${URL_BASE:-https://tienda.nobodi.dev}" \
  node:22-alpine npx -y tsx scripts/probar-fase2.ts
