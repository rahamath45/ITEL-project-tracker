FROM node:20-alpine

WORKDIR /app

# Install backend dependencies
COPY backend/package*.json ./
RUN npm ci --omit=dev

# Copy backend source & SQL migrations/seed
COPY backend/src ./src
COPY database ./database

ENV NODE_ENV=production
ENV PORT=5000
ENV SQL_DIR=/app/database

EXPOSE 5000

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:5000/api/health || exit 1

CMD ["node", "src/index.js"]
