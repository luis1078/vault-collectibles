#!/usr/bin/env bash
# Crea o actualiza el .env de la tienda. Las contraseñas no se ven al escribirlas
# y nunca salen del servidor.
#   bash scripts/configurar.sh
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  cp .env.example .env
fi
chmod 600 .env

# poner CLAVE valor: reemplaza (o agrega) la línea. Va entre comillas simples para que
# Docker Compose no interprete caracteres como "$".
poner() {
  local tmp
  tmp=$(mktemp)
  grep -v "^$1=" .env > "$tmp" || true
  printf "%s='%s'\n" "$1" "$2" >> "$tmp"
  cat "$tmp" > .env
  rm -f "$tmp"
}
valor() { { grep "^$1=" .env || true; } | head -n1 | cut -d= -f2- | tr -d "'\""; }

# claves internas: solo se crean la primera vez (cambiar DB_PASSWORD después rompe la base)
[ -n "$(valor DB_PASSWORD)" ] || poner DB_PASSWORD "$(openssl rand -hex 24)"
[ -n "$(valor SESSION_SECRET)" ] || poner SESSION_SECRET "$(openssl rand -hex 32)"

actual=$(valor ADMIN_USUARIO)
read -rp "Usuario del admin [${actual:-admin}]: " usuario
poner ADMIN_USUARIO "${usuario:-${actual:-admin}}"

read -rsp "Contraseña del admin (mínimo 10 caracteres; no se ve al escribir): " clave; echo
read -rsp "Repítela: " clave2; echo
if [ "$clave" != "$clave2" ]; then
  echo "No coinciden. No cambié la contraseña."
  exit 1
fi
hash=$(printf '%s' "$clave" | docker run --rm -i -v "$PWD/scripts:/s:ro" node:22-alpine node /s/hash-clave.mjs)
unset clave clave2
poner ADMIN_HASH "$hash"

read -rp "WhatsApp para los pedidos, con código de país (ej. 51987654321). Enter = dejar como está: " wa
if [ -n "$wa" ]; then
  poner WHATSAPP_NUMERO "$(printf '%s' "$wa" | tr -cd '0-9')"
fi

rm -f .admin-prueba
echo
echo "Listo. Para que la tienda tome los cambios:"
echo "  docker compose --profile tienda up -d --force-recreate tienda"
