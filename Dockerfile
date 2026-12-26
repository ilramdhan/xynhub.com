# One image per environment: static pages and NEXT_PUBLIC_* are fixed at build time.
FROM node:24.24.0-alpine3.25@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM deps AS build
ARG APP_ENV SITE_URL API_BASE_URL NEXT_PUBLIC_TURNSTILE_SITE_KEY NEXT_PUBLIC_GA_ID
COPY . .
# Only API_TOKEN is needed to build, and only with API_BASE_URL. The Turnstile secret and the IP
# source are read per request, so placeholders satisfy env.ts.
# `mkdir` lets the COPY below work while the repo has no public/ folder.
RUN --mount=type=secret,id=api_token,env=API_TOKEN \
    CLIENT_IP_SOURCE=cloudflare TURNSTILE_SECRET_KEY=unused-at-build pnpm build \
    && mkdir -p public

FROM base AS runtime
# The same public values as the build, so the server cannot drift from its static pages.
ARG APP_ENV SITE_URL API_BASE_URL NEXT_PUBLIC_TURNSTILE_SITE_KEY NEXT_PUBLIC_GA_ID
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 \
    APP_ENV=$APP_ENV SITE_URL=$SITE_URL API_BASE_URL=$API_BASE_URL \
    NEXT_PUBLIC_TURNSTILE_SITE_KEY=$NEXT_PUBLIC_TURNSTILE_SITE_KEY \
    NEXT_PUBLIC_GA_ID=$NEXT_PUBLIC_GA_ID
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
# The legal pages read these files again on every revalidation.
COPY --from=build /app/content ./content
RUN mkdir -p .next/cache && chown 1000:1000 .next/cache
USER 1000:1000
EXPOSE 3000
# An invalid environment does not stop the server, it answers 500. `r.ok` catches that.
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --start-interval=1s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
# Exec form: server.js receives SIGTERM itself and finishes open requests.
CMD ["node", "server.js"]
