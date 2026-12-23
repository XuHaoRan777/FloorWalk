# Mobile 的 Expo Web 版本。构建上下文是仓库根（.\deploy\package.ps1 mobile），基础镜像可由打包脚本换成国内镜像源。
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
RUN pnpm install --frozen-lockfile --filter @apps/mobile...
# packages/tokens 没有 package.json，Mobile 样式按相对路径引用它，整个 packages 一起拷。
COPY packages packages
COPY apps/mobile apps/mobile

# API 地址在构建时写进 JS，只能是公开地址；来自 deploy/.env 的 EXPO_PUBLIC_API_BASE_URL。
# 上下文里没有 apps/mobile/.env*，Expo 只用这里的环境变量。
ARG EXPO_PUBLIC_API_BASE_URL
ENV EXPO_PUBLIC_API_BASE_URL=${EXPO_PUBLIC_API_BASE_URL} \
    NODE_ENV=production \
    CI=1 \
    EXPO_NO_TELEMETRY=1
RUN test -n "$EXPO_PUBLIC_API_BASE_URL" || (echo "缺少构建参数 EXPO_PUBLIC_API_BASE_URL" && exit 1)
RUN pnpm --filter @libs/shared build
# 单 worker 导出，见 docs/context/dev-environment.md「已知偏差」。
RUN cd apps/mobile && node node_modules/expo/bin/cli export --platform web --output-dir dist-web --max-workers 1

# 运行阶段：Caddy 只托管静态文件，监听容器内 80；HTTPS 由共享边缘代理 edge-caddy 负责。
FROM ${CADDY_IMAGE}
COPY apps/mobile/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /repo/apps/mobile/dist-web /srv
EXPOSE 80
