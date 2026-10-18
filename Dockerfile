# syntax=docker/dockerfile:1
# Production image for the blog: Next.js standalone server + Prisma (SQLite).
# Build and run with docker compose — see DEPLOY.md.

FROM node:22-bookworm-slim AS base
# OpenSSL is required by Prisma's query engine.
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ---- 1. Dependencies (cached until package*.json or the schema change) ----
FROM base AS deps
COPY package.json package-lock.json ./
# `npm ci` runs `prisma generate` (postinstall), which needs the schema.
COPY prisma/schema.prisma ./prisma/schema.prisma
RUN npm ci

# ---- 2. Build ----
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Public URL is baked into the build (sitemap, RSS, share images, canonical links).
# DATABASE_URL / AUTH_SECRET are build-only placeholders: no database or real secret
# exists at build time, and this stage is discarded (the runtime gets the real ones).
ARG NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} \
    NEXT_OUTPUT=standalone \
    DATABASE_URL="file:/tmp/build.db" \
    AUTH_SECRET="build-time-placeholder-not-used-at-runtime"
RUN npx prisma generate && npm run build

# ---- 3. Runtime ----
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DATABASE_URL="file:/app/data/blog.db"

# Standalone server + static assets
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
# Prisma: schema + migrations, generated client, and the CLI for `migrate deploy`
COPY --from=builder --chown=node:node /app/prisma/schema.prisma ./prisma/schema.prisma
COPY --from=builder --chown=node:node /app/prisma/migrations ./prisma/migrations
COPY --from=builder --chown=node:node /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder --chown=node:node /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder --chown=node:node /app/node_modules/prisma ./node_modules/prisma
COPY --from=builder --chown=node:node /app/scripts/create-admin.mjs ./scripts/create-admin.mjs
# create-admin.mjs imports bcryptjs directly; the standalone bundle inlines it, so ship the package.
COPY --from=builder --chown=node:node /app/node_modules/bcryptjs ./node_modules/bcryptjs
COPY --chown=node:node docker/entrypoint.sh /usr/local/bin/entrypoint.sh
# Guard against Windows line endings breaking the shebang.
RUN sed -i 's/\r$//' /usr/local/bin/entrypoint.sh && chmod +x /usr/local/bin/entrypoint.sh \
 && mkdir -p /app/data /app/storage/media && chown -R node:node /app/data /app/storage

# Database and uploaded/mirrored images live outside the image.
VOLUME ["/app/data", "/app/storage"]

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["node", "server.js"]
