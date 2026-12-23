# FloorWalk 部署

在 Win11 本机打包镜像，上传到服务器后 `docker load` 运行，服务器上不构建。

## 拓扑

```text
浏览器 → edge-caddy（宿主机 80/443，HTTPS 证书）
           ├─ fw-api.codexu-studio.com    → floorwalk-api:3018     （NestJS API）→ ucloud-pg18:5432、阿里云 OSS、Resend、模型接口
           ├─ fw-web.codexu-studio.com    → floorwalk-web:80       （Caddy 托管 Web 管理台静态文件）
           └─ fw-mobile.codexu-studio.com → floorwalk-mobile:80    （Caddy 托管 Mobile 的 Expo Web 导出）
```

| 项目 | 值 |
| --- | --- |
| 服务器目录 | `/home/apps/floorwalk/`，`docker-compose.yml`、`.env` 和三个 tar 平铺在这里 |
| 容器 | `floorwalk-api`、`floorwalk-web`、`floorwalk-mobile`，镜像同名加 `:latest`，都不映射宿主机端口 |
| 网络 | 外部网络 `uc-docker-net-shared`，`edge-caddy` 和 `ucloud-pg18` 已接入 |
| 数据库 | 服务器已有容器 `ucloud-pg18`，库和角色已建好；schema `floorwalk` 由迁移建立 |
| 照片和头像 | 阿里云 OSS 私有桶（`STORAGE_DRIVER=oss`） |
| 配置 | 只有一份 `deploy/.env`，模板 [`.env.example`](.env.example)；只有 api 运行期读它，web 和 mobile 只在打包时读公开地址 |

`edge-caddy` 部署在 `/home/apps/edge-caddy`，不归本项目管理，只负责证书和按域名转发。缓存头、前端路由回退写在各端自己的 Caddyfile（[`apps/web/Caddyfile`](../apps/web/Caddyfile)、[`apps/mobile/Caddyfile`](../apps/mobile/Caddyfile)）。API 不按客户端 IP 限流或审计，不需要转发真实 IP。

三个前端地址的关系：

- Web 和 Mobile 用 HttpOnly 会话 Cookie 跨子域调用 API。Cookie 是 `SameSite=Strict`，三个子域同属 `codexu-studio.com`，算同站，能带上。
- API 只允许 `CORS_ORIGINS` 里的 Origin 带凭据访问（[ADR 0003](../docs/adr/0003-cors-origin-allowlist.md)）。默认值是 Web 和 Mobile 两个域名，换域名时改这里。
- `VITE_API_BASE_URL`、`EXPO_PUBLIC_API_BASE_URL`、`VITE_IMAGE_ORIGINS` 在打包时写进前端 JS 和 CSP。改了要重新打包 web 或 mobile，只改服务器上的 `.env` 不生效。

## 一次性准备（服务器）

1. DNS：`fw-api`、`fw-web`、`fw-mobile` 三个 `codexu-studio.com` 子域的 A 记录指向服务器公网 IP。
2. OSS：私有读写的桶，建一个只授权这个桶的 RAM 子账号。Web 管理台从浏览器直接加载照片签名链接，桶的跨域设置不用改（`<img>` 不走 CORS）。
3. 边缘站点片段 `/home/apps/edge-caddy/conf/sites/floorwalk.caddy`：

   ```caddy
   fw-api.codexu-studio.com {
   	log {
   		output file /var/log/caddy/floorwalk-api-access.log {
   			roll_size 50MiB
   			roll_keep 5
   		}
   	}
   	reverse_proxy floorwalk-api:3018
   }

   fw-web.codexu-studio.com {
   	log {
   		output file /var/log/caddy/floorwalk-web-access.log {
   			roll_size 50MiB
   			roll_keep 5
   		}
   	}
   	reverse_proxy floorwalk-web:80
   }

   fw-mobile.codexu-studio.com {
   	log {
   		output file /var/log/caddy/floorwalk-mobile-access.log {
   			roll_size 50MiB
   			roll_keep 5
   		}
   	}
   	reverse_proxy floorwalk-mobile:80
   }
   ```

   校验并热加载，不影响其他站点：

   ```bash
   cd /home/apps/edge-caddy
   docker run --rm -v "$PWD/conf:/etc/caddy" caddy:2-alpine caddy validate --config /etc/caddy/Caddyfile
   docker exec edge-caddy caddy reload --config /etc/caddy/Caddyfile
   ```

   热加载后边缘会马上申请三个证书。此时本项目容器还没起，访问返回 502，属正常。

4. 建部署目录：

   ```bash
   mkdir -p /home/apps/floorwalk
   ```

## 本机配置与打包（Win11）

前提：Docker Desktop 正在运行。

1. 复制 `deploy/.env.example` 为 `deploy/.env`，按每个键上方的注释填写。`.env` 不入库。打包只读其中 `VITE_*`、`EXPO_PUBLIC_*` 三个公开地址，其余键原样传到服务器。
2. 打包：

   ```powershell
   .\deploy\package.ps1                  # 三个都打
   .\deploy\package.ps1 api              # 只打 api，可写多个：web mobile
   .\deploy\package.ps1 -Mirror          # 基础镜像直接用国内镜像源
   .\deploy\package.ps1 -SkipBuild       # 不重新构建，只导出本机已有镜像
   ```

产物是 `deploy/floorwalk-api.tar`、`deploy/floorwalk-web.tar`、`deploy/floorwalk-mobile.tar`。新包完整生成后才替换旧包，失败时旧包不动。Docker Hub 拉取基础镜像失败时，脚本自动换 `docker.m.daocloud.io` 重试一次。tar 不入库。

Mobile 镜像是 Expo Web 导出（`expo export --platform web`），不是 APK。浏览器里拍照走系统文件选择，和原生 App 的相机路径不同。

## 首次部署

上传（在本机仓库根执行，`<server>` 换成你的 SSH 主机）：

```powershell
scp deploy/docker-compose.yml deploy/.env deploy/floorwalk-api.tar deploy/floorwalk-web.tar deploy/floorwalk-mobile.tar <server>:/home/apps/floorwalk/
```

服务器上：

```bash
cd /home/apps/floorwalk
chmod 600 .env
docker load -i floorwalk-api.tar
docker load -i floorwalk-web.tar
docker load -i floorwalk-mobile.tar
docker compose config --quiet          # 校验 compose 和 .env 插值，不打印值
docker compose run --rm api node dist/db/migrate.js
docker compose up -d
docker compose ps
```

迁移是版本化前向迁移，重复执行只跑没跑过的，结束后容器自动删除。第一次执行会在库里建 schema `floorwalk`；数据库角色要有在这个库里建 schema 的权限。

确认三个站点：

```bash
curl -s https://fw-api.codexu-studio.com/health          # {"status":"ok"}
curl -sI https://fw-web.codexu-studio.com/ | head -3
curl -sI https://fw-mobile.codexu-studio.com/ | head -3
grep -E 'fw-(api|web|mobile)\.codexu-studio\.com' /home/apps/edge-caddy/logs/caddy.log | tail -5
```

证书日志有 `certificate obtained successfully`、健康检查返回 `{"status":"ok"}`、两个前端返回 `200` 就说明上线了。然后在浏览器打开 `https://fw-web.codexu-studio.com/` 注册一个商家，验证码邮件能收到即 Resend 配置正确。

生产库是空的，不跑种子（`db:seed` 是开发用数据，镜像里也没有）。

## 更新

本机重新打包要更新的服务，上传对应的 tar，然后在服务器上（以 api 为例，web、mobile 把名字换掉）：

```bash
cd /home/apps/floorwalk
docker tag floorwalk-api:latest floorwalk-api:previous
docker load -i floorwalk-api.tar
docker compose run --rm api node dist/db/migrate.js   # 只有 api 带新迁移时需要；没有新迁移也可以跑，什么都不做
docker compose up -d api
```

第二行先把正在运行的镜像另存为 `previous`，供回退用；`docker load` 会覆盖 `latest`。`up -d api` 只重建 api，其他两个容器不动。

- 只改了 `.env` 里的运行期键：上传 `.env` 后 `docker compose up -d api`，compose 发现环境变量变了会重建容器。
- 改了 `VITE_*` 或 `EXPO_PUBLIC_*`：要重新打包 web 或 mobile，只改服务器 `.env` 不生效。
- 只改了 `docker-compose.yml`：上传后 `docker compose up -d`。

## 回退到上一个镜像

```bash
cd /home/apps/floorwalk
docker tag floorwalk-api:previous floorwalk-api:latest
docker compose up -d --force-recreate api
```

只能回退一版：下次更新时 `previous` 会被覆盖。需要更早的版本时，用本机留着的旧 tar 重新 `docker load`。

迁移只能前进。新版本带了迁移，回退 api 镜像不会撤销库里的变化，旧代码遇到新结构可能出错；这种更新前先在 `ucloud-pg18` 上备份 FloorWalk 的库。

释放磁盘用 `docker image prune`，它只删没有标签的悬空镜像，不会删 `previous`。

## 日志

```bash
cd /home/apps/floorwalk
docker compose ps
docker logs --tail 200 -f floorwalk-api
docker logs --tail 50 floorwalk-web
docker logs --tail 50 floorwalk-mobile
tail -f /home/apps/edge-caddy/logs/floorwalk-api-access.log
tail -f /home/apps/edge-caddy/logs/floorwalk-web-access.log
tail -f /home/apps/edge-caddy/logs/floorwalk-mobile-access.log
```

API 日志里有启动配置错误（如 `OSS 配置缺失：…`、`Resend 配置缺失：…`、`OpenAI 配置缺少：…`）和 AI 审核队列、每日任务生成的报错。web、mobile 容器的 Caddy 只输出启动日志，访问日志在边缘代理那边。

| 现象 | 先看 |
| --- | --- |
| 浏览器 502，边缘日志有 `lookup floorwalk-… no such host` | 容器没有运行，或没有接入 `uc-docker-net-shared` |
| api 容器反复重启 | `docker logs floorwalk-api`：缺配置键、`DATABASE_URL` 连不上 `ucloud-pg18` |
| 证书错误 | 边缘 `caddy.log`：DNS 是否已指向服务器；`floorwalk.caddy` 是否已热加载 |
| 前端提示「网络连接失败」 | 浏览器开发者工具：请求是否发往 `fw-api` 域名（打包时的地址）；是否被 CORS 拦截（`CORS_ORIGINS`） |
| 登录后立刻掉线 | Cookie 带 `Secure`，只能走 HTTPS；前端和 API 是否都在 `codexu-studio.com` 下 |
| Web 管理台照片加载失败 | 控制台有 CSP `img-src` 报错时，`VITE_IMAGE_ORIGINS` 和 OSS 签名链接的 Origin 不一致，改后重新打包 web |
| 更新后页面还是旧的 | 浏览器强制刷新；`docker compose ps` 看容器是否在 `up -d` 后重建 |

## 本机冒烟（可选）

本机没有共享网络、边缘代理和 `ucloud-pg18`，`deploy/docker-compose.local.yml` 改用本地网络，把三个容器映射到 `127.0.0.1:3218`～`3220`。`deploy/.env` 的 `DATABASE_URL` 要指向本机能连上的库：

```powershell
docker compose -f deploy/docker-compose.yml -f deploy/docker-compose.local.yml up -d
curl.exe http://127.0.0.1:3218/health
curl.exe -I http://127.0.0.1:3219/
curl.exe -I http://127.0.0.1:3220/
docker compose -f deploy/docker-compose.yml -f deploy/docker-compose.local.yml down
```

镜像里的 API 地址是公网域名，本机浏览器点不通业务接口，本机只验容器能起来、静态文件能取到。
