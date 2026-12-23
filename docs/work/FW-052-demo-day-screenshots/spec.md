# 截图脚本改成典型一天

> ID：`FW-052`
>
> 状态：`approved`

## 目标

`--data demo` 在测试槽走正常业务接口造出 `.visual/demo-day.md` 的典型一天（2026-11-24 15:20，青禾便利三店四账号），脚本自校验汇总/未读/已判定，按角色出 390/360 两档截图与 Figma 帧拼图。承接 FW-049 未满足的 AC-08。

## 非目标

- 不改服务端业务规则（状态机、分数、时间窗、权限）。
- 不改 Figma 稿与 `.visual/demo-day.md` 的数据定义。
- 不追求周期看板数字与 demo-day 演示值逐位相等（看板按真实聚合，步骤五再对）。

## 验收标准

- AC-01（`用户要求`）：`--data demo` 在槽位 1 经正常接口造出：管理员许嘉诚、店长陈晓宁/周雨晴/林嘉言，门店 QH-001/002/003，7 模板 4 AI 标准，「日常七时窗」「早班延长巡检」两方案（各 7 时窗、带任务名）并指派，今日 21 个任务。
- AC-02（`用户要求`）：15:20 时点状态符合 demo-day「按规格重算 2026-11-30」及三批补充：已完成 9、逾期 4、进行中 3、未开始 5；待人工 2（梧桐路/桂花巷下午冷柜·冷柜陈列）；今天已判定 13 条（含南湖午间无上传、截止自动生成的 0 分不合格记录）；南湖开店严重项不合格 67；记录第一页＝11-24 本店 5 条＋11-23 最晚 5 条，历史自 11-01 每日有记录。（2026-12-01 用户原话「『今天已判定』按代码改成 13 条，不改代码。demo-day「按规格重算」那一节是我给错的锚点：到期没上传的任务，截止时补建巡检单、全部判不合格、0 分（task-decisions.ts:157-225），符合产品基线『不合格和未完成扣一样的分』」）
- AC-03（`用户要求`）：通知未读按重排后口径：管理员 5、陈晓宁 2、周雨晴 2、林嘉言 0；聊天含梧桐路下午冷柜 3 条（14:42/14:47 陈晓宁、15:20 许嘉诚）与桂花巷午间 13:18 消息。
- AC-04（`用户要求`）：造数后脚本自校验今日门店汇总 9/21/4/2、各人未读数（5/2/2/0）、今天已判定 13；任一不符非零退出。（2026-12-01 随 AC-02 按用户裁决同步为 13）
- AC-05（`用户要求`）：时间用测试槽时钟锚定 2026-11-24 并按事件时刻推进（时钟不冻结；同一分钟内的多个事件至少差 1 秒），「今天」按门店时区 Asia/Shanghai 判定；服务端读时间统一走已注入的时钟，使今日汇总、今天已判定、聊天与通知的 `created_at` 都落在锚定日期上。（2026-12-01 用户批准扩范围，原话见「批准记录」）
- AC-10（`用户要求`）：testing-only 演示控制口（`/api/testing/clock`、`/clock/tick`、`/ai-failure`）在非演示条件下一律 404——进程未装演示 hooks、`NODE_ENV=production`、`FW_SLOT` 缺失、请求来源非回环地址四条失败路径由仓库内测试逐条取证。（2026-12-01 最终审查 F1 补列，内核第 3 节要求权限面失败路径入 AC）
- AC-09（`用户要求`）：生产仍绑定真实时间——不注入测试时钟时，仓库内测试证明新建记录的 `created_at` 与数据库 `now()` 相差在数秒以内；`app.module.ts` 的时钟绑定不变。（2026-12-01 用户要求）
- AC-06（`用户要求`）：停用变体得南湖店 2/2、逾期 0、店名旁「已停用」；清空方案变体得南湖店「未选用方案」（见替代表 T1）。
- AC-07（`用户要求`）：按角色登录，按路由出 390 与 360 两档截图，目录/命名能与 `.visual/figma.md` 帧节点拼图；覆盖 figma.md 页面稿各路由典型态与数据变体；默认输出目录不再指向已归档单元。
- AC-08（`用户要求`）：造不出的数据按下方替代表处理，不照搬真实 AI 判定或真实系统时间。

### 替代表（造不出 → 用什么代替）

| # | 造不出的原因 | 代替办法 |
| --- | --- | --- |
| T1 | 帧标注「12:10 停用南湖」，但按 `admin.md` 语义 12:10 停用会保留进行中的午间任务（得 2/3、逾期 1），与帧 2/2、逾期 0 矛盾 | 时钟拨到 09:30 后、11:30 前停用南湖店（删未开始无记录任务，保留已提交开店/上午货架），再推进到 15:20；帧面 2/2、逾期 0 一致，停用时刻不在帧上显示 |
| T2 | AI 逐条结论需真实模型，不确定 | 用槽位 fake AI 驱动（`AI_REVIEW_DRIVER=fake`）定结论；待人工 2 条用 `waitForManual`（`--fake-ai-failure`）转人工 |
| T3 | `task_overdue` 通知无 HTTP 触发口 | 时钟推进过截止后由调度器 tick 自然产生；不 SQL 直插通知 |
| T4 | 任意历史 `createdAt/decidedAt` 无普通接口 | 时钟按日推进，经正常上传/判定接口逐日产生 11-01 起历史；判定时间＝截止/强制判定时间由规则自然形成 |
| T5 | 桂花巷午间 13:18 聊天正文 demo-day 未定义 | 管理员经 `POST /inspections/:id/messages` 发一句简短回复（FW-050 已允许管理员回复）；帧上只出现通知行，不展示该正文 |
| T6 | 门店卡封面照片接口无来源 | 今日/门店帧不依赖封面照片（文楷数字＋任务行）；证据照片走上传接口取 evidence，`.visual/demo-photos/` 仅经上传流程使用，不入 App 素材 |

## 验收方式

`B Agent 验收`

脚本运行 + 自校验断言（AC-04）取证；截图与 capture-report 作 AC-07 证据。demo spec 不在机器门内，编译由 `mobile-types`/`mobile-lint` 覆盖。

## 结构与契约

- 服务端时间来源统一到已注入时钟（2026-12-01 批准的写入面，逐个文件）：`apps/api/src/queries/task-review-query.ts` 的 `now()` 改入参；`apps/api/src/controllers/evidence.controller.ts`、`apps/api/src/services/task-decisions.ts`、`apps/api/src/controllers/chat.controller.ts`、`apps/api/src/services/notifications.ts` 四处 INSERT 显式写 `created_at`；`apps/api/src/services/notifications.ts` 加 `now` 入参；`apps/api/src/controllers/dashboard.controller.ts`、`apps/api/src/controllers/inspection.controller.ts` 的裸 `new Date()` 换注入时钟；`apps/api/src/services/task-scheduler.ts` 的 `inspection_tasks` 与 `apps/api/src/services/ai-review-queue.ts` 的 `ai_review_jobs` 两处 INSERT 显式写 `created_at`（2026-12-01 追加批准）→ AC-05
- e2e 测试时钟控制（仅测试 harness，复用现有 DI 时钟令牌；实现方式如 testing-only 控制，类比现有 `/testing/mailbox`）→ AC-05
- 生产绑定不变：`app.module.ts` 仍绑真实时间；无新增生产配置键、无 schema 变化、无共享契约与对外接口字段变化 → AC-09

## 涉及的当前事实

- 无（开发工具与测试数据，不改 `docs/specs/` 行为；`.visual/demo-day.md` 为数据定义，只读不改）

## 依赖

- FW-051：`packages/shared/src/contract/schedules.ts`（方案任务 `name` 字段，造数时填任务名）

## 批准记录

- 批准依据：用户原话「批准，然后直接去开新会话实施」（2026-12-01 批准 FW-051～FW-053 接力线全线 spec，含开单所列 8 项拍板点）
- 批准时间：`2026-12-01`
- 特殊授权：线内本地提交（不推送）
- 归档产物：无

- 批准依据（扩范围）：用户原话「选 A，批准扩范围：本单元可以改 apps/api 里这些地方，让时间来源统一用已注入的时钟。task-review-query.ts 的 now() 改成入参；evidence、task-decisions、chat、notifications 四处 INSERT 显式写 created_at；notifications.ts 加 now 入参；dashboard.controller 和 inspection.controller 里的裸 new Date() 一并换成注入的时钟。不改 schema，不改共享契约，不加配置键，生产环境仍绑定真实时间。改完照这个范围更新 spec 的写入面和 AC-05，在「批准记录」里写上今天这句话。」
- 批准时间（扩范围）：`2026-12-01`
- 附加条件（2026-12-01 用户原话要点）：① 测试时钟不能冻结——聊天/通知/评审都按 `created_at, id` 排序而 id 是 uuid，同一时刻多行顺序随机，脚本按每个事件时刻推进时钟再发请求，同一分钟内多个事件至少差 1 秒；② 加一条测试证明生产绑定仍是真实时间（不注入时钟时 `created_at` 与数据库 `now()` 相差数秒内），全量机器门在最终审查前照常跑一次；③ 把这次的坑写进 `docs/pitfalls.md`，触发条件/现象/根因/规避方式照模板，首次记录 `FW-052`；④ fake AI 产不出打回、改用管理员判定接口那条，先核对受影响帧（记录详情、通知、审核详情）的可见文字有没有区分 AI 打回与管理员打回：没有区分就照做，有区分则在 `demo-day.md` 写明用的是哪种并把对不上的帧列给用户，不改 Figma。
- 特殊授权（扩范围）：写入面放宽到上列 `apps/api` 文件；线内本地提交仍不推送。

- 批准依据（AC-02 修正与两处补范围）：用户原话「『今天已判定』按代码改成 13 条，不改代码……改 AC-02 断言，demo-day 补一句『无上传的到期任务在截止时自动生成 0 分不合格记录，计入今天已判定』，原行标『已被替换』」「task-scheduler.ts:389 的 inspection_tasks.created_at 和 ai-review-queue.ts:88 的 ai_review_jobs.created_at 一并改成注入的时钟，在已批准 A 的范围内……clock-production-binding.test.ts 把这两张表也加进去比对」（2026-12-01）
- 批准时间（AC-02 修正）：`2026-12-01`
- 接力探针：`2026-12-01`：commit-msg 钩子已启用（样例执行退出 0）；执行器为 Codex 桌面版（`create_thread` 由用户点批准）；`--env-keys` 0 缺失；改为用户手动的：无