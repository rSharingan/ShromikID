# Dockerfile for ShramikID Express & Prisma Backend Server (Production / PostgreSQL)
FROM node:20-alpine

WORKDIR /app

# Install OpenSSL for Prisma ORM
RUN apk add --no-cache openssl

# Copy package specifications
COPY package*.json ./
COPY prisma ./prisma/

# Ensure PostgreSQL schema is active for containerized production builds
RUN cp prisma/schema.postgresql.prisma prisma/schema.prisma

# Install dependencies and generate Prisma Client
RUN npm ci
RUN npx prisma generate

# Copy source code
COPY . .

# Keep PostgreSQL schema in place after COPY . .
RUN cp prisma/schema.postgresql.prisma prisma/schema.prisma

# Expose backend port
EXPOSE 5000

# Push schema to PostgreSQL, optionally seed demo data when RUN_SEED=true, then start API server
CMD ["sh", "-c", "npx prisma db push --skip-generate && if [ \"$RUN_SEED\" = \"true\" ]; then node prisma/seed.js; fi && exec node src/index.js"]
