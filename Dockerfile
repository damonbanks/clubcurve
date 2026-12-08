# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS base
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates openssl \
    && rm -rf /var/lib/apt/lists/*

FROM base AS package-manager
RUN apt-get update \
    && apt-get install -y --no-install-recommends g++ make python3 \
    && rm -rf /var/lib/apt/lists/* \
    && corepack enable
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

FROM package-manager AS build
ENV NEXT_TELEMETRY_DISABLED=1 \
    DATABASE_URL=file:/tmp/golf-build.db
RUN --mount=type=cache,target=/pnpm/store,sharing=locked \
    pnpm install --frozen-lockfile --store-dir=/pnpm/store
COPY . .
RUN pnpm db:generate \
    && pnpm build \
    && mkdir -p public

FROM package-manager AS production-dependencies
RUN --mount=type=cache,target=/pnpm/store,sharing=locked \
    pnpm install --frozen-lockfile --prod --store-dir=/pnpm/store

FROM base AS runtime
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PRISMA_HIDE_UPDATE_MESSAGE=true \
    DATABASE_URL=file:/data/db/golf.db \
    DATA_DIRECTORY=/data \
    APP_TIMEZONE=America/Denver \
    HOSTNAME=0.0.0.0 \
    PORT=3000

COPY --from=production-dependencies /app/node_modules ./node_modules
COPY --from=build /app/package.json /app/prisma.config.ts ./
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/.next/standalone ./web
COPY --from=build /app/.next/static ./web/.next/static
COPY --from=build /app/public ./web/public
COPY --chmod=755 docker/entrypoint.sh /usr/local/bin/golf-analytics-entrypoint
RUN mkdir -p /data/db /data/imports /app/web/.next/cache \
    && chown -R node:node /data /app/web/.next/cache

USER node
EXPOSE 3000
ENTRYPOINT ["/usr/local/bin/golf-analytics-entrypoint"]
CMD ["node", "web/server.js"]
