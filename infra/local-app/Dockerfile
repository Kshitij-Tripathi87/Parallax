FROM node:26.13.0-bookworm-slim@sha256:add5c17c14752c54d2f3d519ec46a3815684d41c33f198bcb09fb998f7dcbf68 AS workspace
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --chown=node:node . .
RUN npm ci --ignore-scripts --no-audit --no-fund

FROM workspace AS services
USER node

FROM workspace AS console
USER node
RUN npm run build --workspace @parallax/console
CMD ["node", "node_modules/next/dist/bin/next", "start", "apps-web", "--hostname", "0.0.0.0"]
