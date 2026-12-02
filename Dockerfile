# HAMILTON server: one small image with Node and one bundled file.
# Build:  docker build -t hamilton-server .
# Run:    docker run -p 4141:4141 -v hamilton-data:/data -e HAMILTON_WRITE_TOKEN=<16+ chars> hamilton-server

FROM node:24-slim AS build
WORKDIR /app
RUN npm install -g pnpm@10.19.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages ./packages
COPY apps ./apps
RUN pnpm install --frozen-lockfile
RUN pnpm build:server

FROM node:24-slim
ENV NODE_ENV=production \
    HAMILTON_HOST=0.0.0.0 \
    PORT=4141 \
    HAMILTON_DB=/data/hamilton.db \
    HAMILTON_RESET_AFTER_IDLE_MIN=0
WORKDIR /srv
COPY --from=build /app/dist/server/hamilton-server.mjs ./
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 4141
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
# HAMILTON_WRITE_TOKEN is required: the server refuses to start on a public address without it.
CMD ["node", "hamilton-server.mjs", "serve"]
