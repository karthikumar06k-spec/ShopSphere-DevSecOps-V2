
FROM node:22-alpine

ENV NODE_ENV=production

WORKDIR /app

# Copy root npm manifests and workspace manifests
COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/package.json
COPY api-gateway/package.json ./api-gateway/package.json
COPY product-service/package.json ./product-service/package.json
COPY order-service/package.json ./order-service/package.json

# Install Product Service production dependencies
RUN apk upgrade --no-cache \
    && npm ci --workspace=product-service --omit=dev \
    && npm cache clean --force \
    && rm -rf /usr/local/lib/node_modules/npm \
              /usr/local/bin/npm \
              /usr/local/bin/npx

# Copy Product Service source
COPY --chown=node:node product-service/server.js ./product-service/server.js

WORKDIR /app/product-service

USER node

EXPOSE 3001

CMD ["node", "server.js"]

