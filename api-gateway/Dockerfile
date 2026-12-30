
FROM node:22-alpine

ENV NODE_ENV=production

WORKDIR /app

# Copy root npm manifests and workspace manifests
COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/package.json
COPY api-gateway/package.json ./api-gateway/package.json
COPY product-service/package.json ./product-service/package.json
COPY order-service/package.json ./order-service/package.json

# Install API Gateway production dependencies
RUN apk upgrade --no-cache \
    && npm ci --workspace=api-gateway --omit=dev \
    && npm cache clean --force \
    && rm -rf /usr/local/lib/node_modules/npm \
              /usr/local/bin/npm \
              /usr/local/bin/npx

# Copy API Gateway source
COPY --chown=node:node api-gateway/server.js ./api-gateway/server.js

WORKDIR /app/api-gateway

USER node

EXPOSE 3000

CMD ["node", "server.js"]

