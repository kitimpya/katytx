# HCode: choose Dockerfile, root "/", port 80. All settings are read when the container starts.
# When the public values below also reach the build, every page is made here instead of on the live server.
# Never add SUPABASE_SECRET_KEY here: build values can be read from the finished image.
FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
COPY scripts/copy-map-worker.mjs scripts/
RUN npm ci --no-audit --no-fund
COPY . .
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_GA_ID
ARG NEXT_PUBLIC_GTM_ID
ARG NEXT_PUBLIC_GOOGLE_VERIFICATION
ARG NEXT_PUBLIC_MAP_STYLE_URL
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=80
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=build /app/supabase/migrations ./supabase/migrations
COPY --from=build /app/supabase/seed ./supabase/seed
COPY --from=build /app/certs ./certs
COPY --from=build /app/scripts/start.mjs /app/scripts/setup-database.mjs ./scripts/
# The database setup needs one library that the website itself does not use.
RUN cd scripts && npm init -y >/dev/null && npm install --no-audit --no-fund pg@8
# HCode's Next.js preset fills in "next start" as the start command. Make that run the same start script.
RUN printf '#!/bin/sh\ncd /app && exec node scripts/start.mjs\n' > /usr/local/bin/next && chmod +x /usr/local/bin/next
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --start-period=120s CMD wget -qO- http://127.0.0.1:${PORT}/robots.txt >/dev/null || exit 1
CMD ["node", "scripts/start.mjs"]
