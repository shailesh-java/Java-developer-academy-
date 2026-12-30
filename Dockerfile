FROM node:22-bookworm-slim

# Install Python 3 and OpenJDK 21 so Java, Python 3, and SQLite run live on Railway
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    openjdk-21-jdk-headless \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Build Vite production frontend into /app/dist
RUN npm run build

ENV NODE_ENV=production
EXPOSE 3000

CMD ["npx", "tsx", "server.ts"]
