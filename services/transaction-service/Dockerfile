FROM node:20-alpine
WORKDIR /app

RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# 1. Installer les dépendances du service
## Install dependencies at image root so shared/ can require them
# Copy the service package.json to image root and install to /app/node_modules
COPY services/transaction-service/package*.json ./package.json
RUN npm install --omit=dev && npm cache clean --force

# Copy the whole service directory and shared code preserving repo layout
COPY services/transaction-service ./services/transaction-service
COPY shared ./shared

USER appuser
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3000/health/live || exit 1

CMD ["node", "services/transaction-service/src/app.js"]
