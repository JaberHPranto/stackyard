# Build from the repository root, because the app reads lessons from labs/:
#   docker build -f web/Dockerfile .
FROM node:22-slim AS base
WORKDIR /app/web
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS build
RUN npm install --global pnpm@10.28.0
# Dependencies first, so editing code doesn't reinstall them.
COPY web/package.json web/pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY labs /app/labs
COPY web ./
RUN NEXT_OUTPUT=standalone pnpm build

FROM base AS run
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 LABS_DIR=/app/labs
COPY --from=build /app/labs /app/labs
COPY --from=build /app/web/.next/standalone ./
COPY --from=build /app/web/.next/static ./.next/static
COPY --from=build /app/web/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
