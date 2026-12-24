# Build from the repo root: docker build -f apps/internal/Dockerfile -t linnium-internal .
FROM node:22-alpine AS base
ENV PNPM_HOME=/pnpm NEXT_TELEMETRY_DISABLED=1 TURBO_TELEMETRY_DISABLED=1
ENV PATH="$PNPM_HOME:$PATH"
WORKDIR /repo

# Keep only what internal needs.
FROM base AS prune
COPY . .
RUN npx --yes turbo@2.11.17 prune internal --docker

FROM base AS build
COPY --from=prune /repo/out/json/ .
RUN npm install --global "$(node -p "require('./package.json').packageManager")"
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
COPY --from=prune /repo/out/full/ .

# NEXT_PUBLIC_ values are written into the browser bundle at build time.
ARG NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_ACCOUNT_URL NEXT_PUBLIC_INTERNAL_URL
ARG NEXT_PUBLIC_REPYX_APP_URL NEXT_PUBLIC_SENTRY_DSN SENTRY_ORG SENTRY_PROJECT
ENV DEPLOY_TARGET=ecs
RUN --mount=type=secret,id=SENTRY_AUTH_TOKEN,env=SENTRY_AUTH_TOKEN \
  pnpm turbo run build --filter=internal

FROM node:22-alpine AS run
WORKDIR /repo
ENV NODE_ENV=production DEPLOY_TARGET=ecs NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0 PORT=3001
COPY --from=build --chown=node:node /repo/apps/internal/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/internal/.next/static ./apps/internal/.next/static
USER node
EXPOSE 3001
CMD ["node", "apps/internal/server.js"]
