# ── Dockerfile for KG's Computer Services ──
FROM node:20-alpine

WORKDIR /app

# Install deps first for better layer caching
COPY package*.json ./
RUN npm ci --omit=optional

# App source
COPY . .

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

# Run migrations, seed, then start the server.
# (DB must be reachable — see docker-compose.yml healthcheck / your host's DB.)
CMD ["sh", "-c", "node database/migrate.js && node database/seed.js && node server.js"]
