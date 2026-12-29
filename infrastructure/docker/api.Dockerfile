FROM node:22-bookworm-slim
WORKDIR /jc
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/* && corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages ./packages
COPY apps/api ./apps/api
RUN pnpm --filter @jc/api... install --frozen-lockfile && pnpm --filter @jc/api build
ENV NODE_ENV=production
USER node
WORKDIR /jc/apps/api
EXPOSE 3100
CMD ["node","dist/main.js"]
