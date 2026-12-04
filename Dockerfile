# versões fixas das imagens base: o mesmo Dockerfile gera a mesma imagem, e uma atualização de
# imagem entra por um commit (e não sozinha, no meio de um deploy)

# --- dependências: instaladas com o bun a partir do bun.lock ---
FROM oven/bun:1.3.14 AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# --- build: o next build roda no Node ---
FROM node:22.23.5-bookworm-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# variáveis NEXT_PUBLIC_* são gravadas no JavaScript durante o build. Como ARG, mudar o valor
# invalida o cache desta etapa e força um next build novo (com env comum o cache era reaproveitado)
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_TELEMETRY_DISABLED=1
RUN npx next build

# --- runtime: só o servidor mínimo do output "standalone" (sem node_modules completo nem devDependencies) ---
FROM node:22.23.5-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
# o server.js do standalone escuta no HOSTNAME; no Docker ele vem com o id do container
ENV HOSTNAME=0.0.0.0

# o healthcheck do Coolify roda curl ou wget dentro do container, e a imagem slim não traz nenhum
RUN apt-get update && apt-get install -y --no-install-recommends wget && rm -rf /var/lib/apt/lists/*

COPY --from=build /app/public ./public
# o usuário node precisa escrever em .next/cache (cache das imagens otimizadas pelo next/image)
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
