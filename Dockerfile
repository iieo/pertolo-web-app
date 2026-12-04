# syntax=docker/dockerfile:1
# Node-Version gleich mit .nvmrc halten. Digest-Pin, damit ein neu gebautes Tag nicht unbemerkt
# ein anderes Image liefert; scripts/ci/check-node-security-release.ts meldet Security-Releases.
FROM node:22.23.5-alpine3.24@sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a AS base

FROM base AS deps

RUN apk add --no-cache libc6-compat

WORKDIR /app

COPY package.json pnpm-lock.yaml* pnpm-workspace.yaml ./
RUN corepack enable pnpm && pnpm i --frozen-lockfile

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Der Build rendert Seiten vor und liest dabei die Datenbank. Werte kommen als BuildKit-Secret
# (docker build --secret id=DATABASE_URL,env=DATABASE_URL …) und landen so in keinem Layer.
# .dockerignore hält .env aus dem Build-Kontext; ohne Secret bleibt die Variable leer.
RUN --mount=type=secret,id=DATABASE_URL,env=DATABASE_URL \
    --mount=type=secret,id=BETTER_AUTH_SECRET,env=BETTER_AUTH_SECRET \
    npm run build

FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production

# Zur Laufzeit läuft nur `node server.js`. npm, corepack und yarn aus dem Basis-Image brächten
# eigene verwundbare Abhängigkeiten (tar, cross-spawn …) mit, deshalb raus. apk upgrade holt
# Alpine-Fixes, die noch nicht im Basis-Image stecken.
RUN apk upgrade --no-cache \
    && rm -rf /usr/local/lib/node_modules /opt/yarn-* \
    /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
    /usr/local/bin/yarn /usr/local/bin/yarnpkg

RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001

COPY --from=builder /app/public ./public

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME=0.0.0.0

CMD ["node", "server.js"]
