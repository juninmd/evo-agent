FROM mcr.microsoft.com/playwright:v1.66.0-noble AS builder
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential python3 \
    && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci
COPY tsconfig.json biome.json ./
COPY src/ ./src/
RUN npm run build && npm prune --omit=dev
# The Playwright image moved node from /usr/bin to /usr/local/bin in 1.66;
# resolve it here so the runtime stage never hardcodes the base image layout.
RUN cp "$(readlink -f "$(command -v node)")" /tmp/node

# Só o chromium-headless-shell (o crawler usa chromium.launch({ headless: true })).
# A imagem do Playwright traz chromium, firefox, webkit e as libs dos três (~3,6GB).
FROM builder AS browsers
RUN mkdir -p /out && cp -a /ms-playwright/chromium_headless_shell-* /out/

FROM ubuntu:24.04
# The crons and the daily-edition day key are both BRT wall time; the base
# image defaults to UTC, which shifted the 22h sweep into the next local day.
ENV TZ=America/Sao_Paulo \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
    LANG=C.UTF-8 \
    LC_ALL=C.UTF-8
WORKDIR /app
COPY --from=builder /tmp/node /usr/bin/node
COPY package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=browsers /out /ms-playwright
# libatomic1 (node), tzdata (TZ acima), ca-certificates e as libs só do headless shell.
RUN apt-get update \
    && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends libatomic1 tzdata ca-certificates \
    && node node_modules/playwright/cli.js install-deps chromium-headless-shell \
    && rm -rf /var/lib/apt/lists/*

# executa app sem privilegio (DS-0002)
RUN groupadd -g 10001 app && useradd -u 10001 -m -g app -s /bin/sh app
# /app/data guarda o knowledge.db (config.dbPath). Precisa ser do app antes do
# VOLUME: um volume nomeado novo herda o dono do diretório da imagem, e com
# root o SQLite falha com SQLITE_CANTOPEN na primeira escrita (#97).
RUN install -d -o app -g app /app/data
VOLUME ["/app/data"]
USER app
CMD ["node", "dist/index.js"]
