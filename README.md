# FloorWalk

FloorWalk 是面向中小连锁门店的巡检系统。店长按清单现场拍照，商家管理员可以启用 AI 逐项审核，并在看板上查看各门店的巡检完成率和得分。

## 在线体验

- 移动端 [https://fw-mobile.codexu-studio.com](https://fw-mobile.codexu-studio.com)
- Web 端 [https://fw-web.codexu-studio.com](https://fw-web.codexu-studio.com)

## 演示账号

以下账号属于 Northbean 演示商家。

| 角色 | 账号 | 密码 |
| --- | --- | --- |
| 商家管理员 | `hq@northbean.example` | `northbean-demo` |
| 店长（NB-001） | `inspector@northbean.example` | `northbean-demo` |

## 项目功能

店长使用移动端完成巡检。商家管理员可以在 Web 控制台或移动端管理门店、审核巡检单和查看报表。

| 功能 | 使用方式 |
| --- | --- |
| 门店与账号 | 管理员注册商家、添加门店，为每家店分配店长账号。店长只能查看本店的任务和记录。 |
| 巡检模板 | 按场景创建多套清单，逐项设置验收要点、最低照片数和严重项，按模板配置 AI 审核标准。 |
| 日程与任务 | 将每周循环日程批量分配给门店，设置跨午夜的巡检时段或跳过日期。系统按商家时区生成每日任务。 |
| 现场巡检 | 店长查看今日任务，按检查项拍照、填写自评和备注。被打回的项目可重拍提交，最晚可延至任务截止后一小时。 |
| AI 与人工审核 | AI 逐项判断，照片模糊或关键部位缺失时打回重拍。关闭 AI 或重试失败时转人工审核，管理员也可改判已有结论。 |
| 沟通与通知 | 店长和管理员可在巡检单内发送文字和图片。店长收到重拍提醒，管理员收到逾期和待审核提醒。 |
| 巡检看板 | 查看各店当天的任务进度和异常项，按周或月对比门店完成率、逾期数和平均分，查看店长自检准确率。 |

## 技术栈

| 模块 | 主要技术 |
| --- | --- |
| 工程与共享契约 | TypeScript、pnpm Workspaces、Zod，三端通过 [`@libs/shared`](packages/shared) 共享类型和校验规则 |
| [Web 控制台](apps/web) | React 19、Vite、TanStack Router、TanStack Query、Tailwind CSS、Radix UI |
| [移动端](apps/mobile) | React Native、Expo SDK 58、Expo Router、TanStack Query、NativeWind、gluestack UI，浏览器体验版使用 React Native Web |
| [后端 API](apps/api) | Node.js 24、NestJS、Express、PostgreSQL、Drizzle ORM |
| AI 与图片处理 | OpenAI SDK 对接兼容的视觉模型，Sharp 处理图片，支持本地文件存储和阿里云 OSS |
| 测试与代码检查 | Vitest、Supertest、Playwright、ESLint、Prettier |
| [部署](deploy/deploy.md) | Docker、Docker Compose、Caddy |

## 项目文档

- [工程骨架](docs/specs/workspace.md) 与 [巡检主链](docs/specs/inspection.md)
- 协议：[`AGENTS.md`](AGENTS.md)
- 文档入口：[`docs/index.md`](docs/index.md)
- 产品基线：[`docs/context/product.md`](docs/context/product.md)
- 本地启动：[`docs/howto/local-development.md`](docs/howto/local-development.md)
