# 构建上下文是仓库根（.\deploy\package.ps1 web），基础镜像可由打包脚本换成国内镜像源。
ARG NODE_IMAGE=node:24-alpine
ARG CADDY_IMAGE=caddy:2-alpine

FROM ${NODE_IMAGE} AS build

WORKDIR /repo
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/mobile/package.json apps/mobile/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile --filter @apps/web...
# packages/tokens 没有 package.json，Web 样式按相对路径引用它，整个 packages 一起拷。
COPY packages packages
COPY apps/web apps/web

# API 地址在构建时写进 JS 和 CSP，只能是公开地址；来自 deploy/.env 的 VITE_API_BASE_URL。
# PORT 只供 vite.config.ts 的端口校验，生产包不监听它。
# VITE_IMAGE_ORIGINS 是存储用 OSS 时照片所在的 Origin，写进 CSP 的 img-src。
ARG VITE_API_BASE_URL
ARG VITE_IMAGE_ORIGINS=
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL} \
    VITE_IMAGE_ORIGINS=${VITE_IMAGE_ORIGINS} \
    PORT=3019
RUN test -n "$VITE_API_BASE_URL" || (echo "缺少构建参数 VITE_API_BASE_URL" && exit 1)
RUN pnpm --filter @libs/shared build && pnpm --filter @apps/web build

# 运行阶段：Caddy 只托管静态文件，监听容器内 80；HTTPS 由共享边缘代理 edge-caddy 负责。
FROM ${CADDY_IMAGE}
COPY apps/web/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /repo/apps/web/dist /srv
EXPOSE 80
