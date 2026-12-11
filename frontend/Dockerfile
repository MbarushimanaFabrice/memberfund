# ---- base ----
FROM node:24-alpine AS base
WORKDIR /app
RUN apk add --no-cache tini

# ---- deps ----
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# ---- build ----
FROM deps AS build
# Both are read when the app is built, not when it runs: rebuild after changing them.
# The server forwards /api to this address (the API's Compose service name).
ARG API_PROXY_TARGET=http://api:4000
ARG VITE_GOOGLE_CLIENT_ID=
ENV API_PROXY_TARGET=$API_PROXY_TARGET VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID
COPY . .
RUN npm run build

# ---- runtime ----
# .output is self-contained (Nitro bundles what it needs), so no node_modules here.
FROM base AS runtime
ENV NODE_ENV=production HOST=0.0.0.0 PORT=5173
COPY --from=build /app/.output ./.output
RUN addgroup -S app && adduser -S app -G app
USER app
EXPOSE 5173
HEALTHCHECK --interval=15s --timeout=3s --retries=5 \
  CMD wget -qO /dev/null http://127.0.0.1:5173/ || exit 1
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", ".output/server/index.mjs"]

# ---- dev (used by the override file): Vite dev server with hot reload ----
FROM deps AS dev
ENV NODE_ENV=development PORT=5173
COPY . .
EXPOSE 5173
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["npx", "vite", "dev", "--host", "0.0.0.0"]
