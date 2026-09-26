# Multi-Stage Production Build for NestJS Monorepo (Railway Cloud)

# Stage 1: Build & Compile
FROM node:22-alpine AS builder

WORKDIR /app

RUN apk add --no-cache libc6-compat

# Copy dependency manifests
COPY package.json yarn.lock tsconfig.base.json ./
COPY apps/be/package.json ./apps/be/
COPY apps/fe/package.json ./apps/fe/

# Install all dependencies (including devDependencies for TypeScript compilation)
RUN yarn install --frozen-lockfile

# Copy backend source & config
COPY apps/be ./apps/be

# Build backend
WORKDIR /app/apps/be
RUN yarn build

# Stage 2: Production Runner Image
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

# Copy root workspace manifests
COPY package.json yarn.lock tsconfig.base.json ./
COPY apps/be/package.json ./apps/be/
COPY apps/fe/package.json ./apps/fe/

# Install production dependencies only
RUN yarn install --production --frozen-lockfile && yarn cache clean

# Copy compiled dist from builder stage
COPY --from=builder /app/apps/be/dist ./apps/be/dist

WORKDIR /app/apps/be

EXPOSE 5000

ENV PORT=5000

CMD ["node", "dist/main"]
