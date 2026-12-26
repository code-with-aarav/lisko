FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.33.2 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/game-engine/package.json packages/game-engine/
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/

RUN pnpm install --frozen-lockfile --prod=false

COPY packages packages
COPY apps apps
RUN pnpm build && pnpm prune --prod

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3001
ENV TRUST_PROXY=1
ENV STATIC_DIR=/app/apps/web/dist
ENV DATABASE_SSL=true
ENV DATABASE_SSL_REJECT_UNAUTHORIZED=true

COPY --from=build --chown=node:node /app/package.json /app/pnpm-workspace.yaml ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/packages/shared/package.json /app/packages/shared/
COPY --from=build --chown=node:node /app/packages/shared/dist /app/packages/shared/dist
COPY --from=build --chown=node:node /app/packages/shared/node_modules /app/packages/shared/node_modules
COPY --from=build --chown=node:node /app/packages/game-engine/package.json /app/packages/game-engine/
COPY --from=build --chown=node:node /app/packages/game-engine/dist /app/packages/game-engine/dist
COPY --from=build --chown=node:node /app/packages/game-engine/node_modules /app/packages/game-engine/node_modules
COPY --from=build --chown=node:node /app/apps/server/package.json /app/apps/server/
COPY --from=build --chown=node:node /app/apps/server/dist /app/apps/server/dist
COPY --from=build --chown=node:node /app/apps/server/node_modules /app/apps/server/node_modules
COPY --from=build --chown=node:node /app/apps/web/dist /app/apps/web/dist

USER node
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3001) + '/api/v1/ready').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "apps/server/dist/index.js"]
