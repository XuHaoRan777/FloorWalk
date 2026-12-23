# 构建上下文是仓库根（.\deploy\package.ps1 api），基础镜像可由打包脚本换成国内镜像源。
ARG NODE_IMAGE=node:24-alpine

FROM ${NODE_IMAGE} AS build

WORKDIR /repo
RUN corepack enable
# 先只拷清单装依赖，源码改动不让依赖层失效。四个 package.json 都要在，冻结锁文件才对得上 workspace。
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/mobile/package.json apps/mobile/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile --filter @apps/api...
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN pnpm --filter @libs/shared build && pnpm --filter @apps/api build
# 只取生产依赖（含已构建的 @libs/shared）到 /out，运行镜像不带 TypeScript、Nest CLI 和源码。
RUN pnpm --filter @apps/api deploy --prod --legacy /out

FROM ${NODE_IMAGE}

ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out/package.json ./package.json
COPY --from=build --chown=node:node /out/node_modules ./node_modules
# legacy deploy 把 workspace 包 @libs/shared 做成指向 /repo 的符号链接，运行镜像里没有 /repo；
# 换成真实目录：只放它的 package.json、构建产物和它自己的生产依赖（zod 已在 /out 顶层）。
RUN rm ./node_modules/@libs/shared
COPY --from=build --chown=node:node /repo/packages/shared/package.json ./node_modules/@libs/shared/package.json
COPY --from=build --chown=node:node /repo/packages/shared/dist ./node_modules/@libs/shared/dist
COPY --from=build --chown=node:node /repo/apps/api/dist ./dist
# 迁移脚本 dist/db/migrate.js 按 ../../drizzle 找迁移文件，即 /app/drizzle。
COPY --from=build --chown=node:node /repo/apps/api/drizzle ./drizzle
# STORAGE_DRIVER=local 时的存储目录；compose 把命名卷挂到这里，卷首次创建时沿用这个属主。
RUN mkdir -p /data/storage && chown node:node /data/storage
USER node
EXPOSE 3018
CMD ["node", "dist/main.js"]
