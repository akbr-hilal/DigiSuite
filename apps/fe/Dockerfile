# Multi-Stage Production Build for Next.js Monorepo

# Stage 1: Build & Compile
FROM node:22-alpine AS builder

WORKDIR /app

RUN apk add --no-cache libc6-compat

# Copy workspace dependency manifests & root tailwind/postcss configs
COPY package.json yarn.lock tsconfig.base.json ./
COPY postcss.config.js postcss.config.mjs tailwind.config.js ./
COPY apps/be/package.json ./apps/be/
COPY apps/fe/package.json ./apps/fe/

# Install all dependencies for build
RUN yarn install --frozen-lockfile

# Copy frontend source
COPY apps/fe ./apps/fe

# Environment variables for build time (e.g. API URL)
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_APP_ENV
ARG NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
ENV NEXT_PUBLIC_APP_ENV=${NEXT_PUBLIC_APP_ENV:-production}
ENV NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY=${NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY}
ENV NEXT_IGNORE_INCORRECT_LOCKFILE="true"

WORKDIR /app/apps/fe
RUN yarn build

# Stage 2: Production Runner
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Copy root workspace manifests
COPY package.json yarn.lock tsconfig.base.json ./
COPY apps/be/package.json ./apps/be/
COPY apps/fe/package.json ./apps/fe/

# Install production dependencies only
RUN yarn install --production --frozen-lockfile && yarn cache clean

# Copy compiled Next.js build and static assets
COPY --from=builder /app/apps/fe/.next ./apps/fe/.next
COPY --from=builder /app/apps/fe/public ./apps/fe/public

WORKDIR /app/apps/fe

EXPOSE 3000

CMD ["yarn", "start"]
