# Stage 1: Build React + TypeScript SPA
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY index.html postcss.config.js tailwind.config.js tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts ./
COPY src ./src
RUN npm run build

# Stage 2: Production HTTP + VerneMQ Bridge Server
FROM node:22-alpine
WORKDIR /app

ENV NODE_ENV=production
ENV BRIDGE_HOST=0.0.0.0
ENV PORT=8080

COPY --from=builder /app/dist ./dist
COPY server ./server
COPY package.json ./package.json

USER node
EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/vmq-bridge/ping || exit 1

CMD ["node", "server/index.mjs"]
