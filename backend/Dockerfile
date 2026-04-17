FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --production=false

# Build TypeScript
COPY tsconfig.json .
COPY src ./src
RUN npm run build

# Production image
FROM node:20-alpine

WORKDIR /app

# Create upload temp dir
RUN mkdir -p /tmp/guardguard-uploads

COPY package*.json ./
RUN npm ci --production=true

COPY --from=0 /app/dist ./dist

EXPOSE 3000

CMD ["node", "dist/index.js"]
