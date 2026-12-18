# Imagen de la tienda: Next.js en modo "standalone" (solo lo necesario para correr).

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    MEDIA_DIR=/app/media
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
# migraciones y datos semilla: la app los usa al arrancar
COPY --chown=node:node drizzle ./drizzle
COPY --chown=node:node semilla ./semilla
RUN mkdir -p /app/media && chown node:node /app/media
# "node" es el usuario 1000: las fotos subidas quedan a nombre de luis en el servidor
USER node
EXPOSE 3000
CMD ["node", "server.js"]
