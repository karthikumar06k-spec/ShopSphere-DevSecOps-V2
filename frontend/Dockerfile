
FROM node:22-alpine AS build

WORKDIR /app

# Copy root npm manifests and workspace manifests
COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/package.json
COPY api-gateway/package.json ./api-gateway/package.json
COPY product-service/package.json ./product-service/package.json
COPY order-service/package.json ./order-service/package.json

# Install exact dependencies from the root lockfile
RUN npm ci --workspace=frontend

# Copy frontend application source
COPY frontend/ ./frontend/

# Build the React frontend
WORKDIR /app/frontend

ARG VITE_API_URL=/api
ENV VITE_API_URL=${VITE_API_URL}

RUN npm run build

# Production web server
FROM nginx:stable-alpine3.24
RUN apk upgrade --no-cache

COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html

# Prepare writable directories for the non-root Nginx user
RUN mkdir -p /var/cache/nginx /var/log/nginx \
    && touch /var/run/nginx.pid \
    && chown -R nginx:nginx /var/cache/nginx /var/log/nginx \
    && chown nginx:nginx /var/run/nginx.pid

# Run Nginx without root privileges
USER nginx

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/ >/dev/null || exit 1
