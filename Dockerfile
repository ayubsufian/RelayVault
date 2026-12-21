# syntax=docker/dockerfile:1

FROM node:26-bookworm-slim AS frontend-build
WORKDIR /app

COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
RUN npm ci --include-workspace-root=false

COPY frontend ./frontend
RUN npm run build:frontend

FROM node:26-bookworm-slim AS api
WORKDIR /app

COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
RUN npm ci --omit=dev --include-workspace-root=false

COPY backend/src ./backend/src
COPY backend/scripts ./backend/scripts

ENV NODE_ENV=production \
    PORT=8000
EXPOSE 8000
USER node
CMD ["node", "backend/src/index.js"]

FROM nginx/nginx-unprivileged:1.30.9-alpine3.24-slim AS web
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=frontend-build /app/frontend/dist /usr/share/nginx/html
