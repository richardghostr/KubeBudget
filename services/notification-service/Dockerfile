FROM node:20-alpine
WORKDIR /app

RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# Copy service package.json to image root and install at /app so shared/ can use node_modules
COPY services/notification-service/package*.json ./package.json
RUN npm install --omit=dev && npm cache clean --force

# Copy the whole service directory and shared code preserving repo layout
COPY services/notification-service ./services/notification-service
COPY shared ./shared

USER appuser
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3000/health/live || exit 1

CMD ["node", "services/notification-service/src/app.js"]
