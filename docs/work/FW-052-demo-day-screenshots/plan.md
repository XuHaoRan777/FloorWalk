# 截图脚本改成典型一天 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：无
- 阻塞：无
- 下一步：已归档；下游 FW-053 已复核并记入其 plan

Preflight：写入面＝`tests/mobile/demo-screenshot-data.ts`、`tests/mobile/demo-screenshots.spec.ts`、`scripts/dev/mobile-screenshots.mjs`、e2e harness（`scripts/e2e-api.mjs`/`playwright.mobile.config.ts`/`tests/e2e/` 测试时钟）、2026-12-01 批准的 `apps/api` 时间来源文件（见 spec「结构与契约」）、`apps/api/src/tests/` 生产绑定测试、`docs/pitfalls.md`。槽位 1 每次运行 TRUNCATE+重 seed，典型一天须单次运行内造完。后端/Metro 经 `proc.mjs` 起停。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 时间来源统一 + 测试时钟 + 造数骨架：按批准范围改 `apps/api` 读时间点；e2e 时钟锚定 11-24 并按事件推进；正常接口建组织/三店/四账号/7 模板/4 标准/两方案（带任务名）/指派 | `done` | AC-01、AC-05、AC-09：脚本运行日志 + 自校验 + 生产绑定测试 |
| T02 | 典型一天状态与历史：按时刻推进上传/判定/fake AI/转人工/逾期，造今日状态、已判定 13、待人工 2、记录历史与分页 | `done` | AC-02、AC-08：自校验 + 脚本输出 |
| T03 | 通知未读与聊天：事件产通知、已读标记、梧桐路冷柜 3 条 + 桂花巷午间 13:18 | `done` | AC-03：未读数自校验 |
| T04 | 自校验门：汇总 9/21/4/2、未读 5/2/2/0、已判定 13，不符非零退出 | `done` | AC-04：脚本断言 |
| T05 | 停用与清空变体：南湖 2/2 逾期 0、未选用方案 | `done` | AC-06：变体截图 + 自校验 |
| T06 | 截图输出对齐帧：按角色 390/360，覆盖 figma 各路由，命名拼图，改默认输出目录 | `done` | AC-07：截图 + `capture-report.json` |
| T07 | 最终代码审查 | `done` | 全量机器门 + 独立审查 |

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 | passed | `node scripts/dev/mobile-screenshots.mjs --slot 1 --data demo` | `.visual/demo-day/screenshots/capture-report.json` | AC-01：青禾便利／QH-001~003／许嘉诚+三店长／7 模板／4 AI 标准／两方案各 7 时窗带任务名并指派；11-24 生成 21 个任务 |
| T01 | passed | `node scripts/dev/mobile-screenshots.mjs --slot 1 --data demo` | `tests/e2e/demo-clock.mjs` | AC-05：锚定 2026-11-24 15:20（Asia/Shanghai），按事件推进、拒绝回拨与同毫秒；演示模式停用后台 60s tick，只走显式 `/testing/clock/tick` |
| T01 | passed | `$env:FW_SLOT='2'; pnpm --filter @apps/api test` | `apps/api/src/tests/clock-production-binding.test.ts` | AC-09：不 override 时钟，5 用例比对 inspections／inspection_items／chat_messages／notifications／inspection_tasks／ai_review_jobs 与 DB `now()`，容差 5s；全套 31 文件 196 通过、5 既有 smoke 跳过；清理后槽 2 无残留 |
| T07 | passed | `$env:FW_SLOT='2'; pnpm --filter @apps/api test` | `apps/api/src/tests/testing-demo-gate.test.ts` | AC-10：hooks 缺失／NODE_ENV=production／FW_SLOT 缺失三条失败路径下四个路由各 404，另有一条正控证明三条件齐备才放行 |
| T02 | passed | `node scripts/dev/mobile-screenshots.mjs --slot 1 --data demo` | `tests/mobile/demo-day-script.ts` | AC-02：记录首页断言今日 5 条＋11-23 最晚 5 条（闭店/备货/下午冷柜/客区/午间），并翻页断言 11-01～11-24 每日有记录；已完成 9／逾期 4／进行中 3／未开始 5、待人工 2（两店下午冷柜·冷柜陈列）、今天已判定 13（含南湖午间 0 分）、南湖开店 67；记录第一页 11-24 本店 5＋11-23 最晚 5；历史 11-01 起每日有记录 |
| T02 | passed | `node scripts/dev/mobile-screenshots.mjs --slot 1 --data demo` | `tests/mobile/demo-day-script.ts` | AC-08：T1 改 10:00 停用、T2 用 item 级 fake AI 失败注入转人工、T3 由调度器 tick 产逾期、T4 按日推进造历史、T5 管理员经接口回复、T6 照片走上传接口；无 SQL 直插业务行 |
| T03 | passed | `node scripts/dev/mobile-screenshots.mjs --slot 1 --data demo` | `.visual/demo-day/screenshots/raw-390/manager-chat.png` | AC-03：未读 管理员 5／陈晓宁 2／周雨晴 2／林嘉言 0；梧桐路下午冷柜聊天 3 条（14:42、14:47 陈晓宁，15:20 许嘉诚）；桂花巷午间 13:18 管理员回复 |
| T04 | passed | `node scripts/dev/mobile-screenshots.mjs --slot 1 --data demo` | `.visual/demo-day/screenshots/capture-report.json` | AC-04：脚本末尾 `expect(counts).toEqual(...)`，不符即非零退出；本轮 `1 passed (2.8m)`，counts 与 AC 一致 |
| T05 | passed | `node scripts/dev/mobile-screenshots.mjs --slot 1 --data demo` | `.visual/demo-day/screenshots/admin-site-schedules-unassigned.png` | AC-06：南湖 2/2、逾期 0，页面可见「已停用」；清空方案后可见「未选用方案」，两条均由 locator 断言 |
| T06 | passed | `node scripts/dev/mobile-screenshots.mjs --slot 1 --data demo` | `.visual/demo-day/screenshots/capture-report.json` | AC-07：31 个路由/变体 × 390/360 全覆盖（31/31），命名与 figma 帧对应，默认输出目录改到 `.visual/demo-day/screenshots` |

| T07 | passed | `python scripts/gate.py` | `scripts/workflow.conf` | 全量 6 门在最终代码上通过：docs 0.3s／workflow 56.6s／mobile-types 2.0s／mobile-lint 1.6s／mobile-e2e 216.5s／web-baseline 593.3s；HEAD 83b0e37，指纹 98745c15c0187caa。先前一次 web-baseline 红是与 API 测试并行的资源争用，单独重跑不复现 |
| T07 | passed | `git diff 84f8b0e..320fad2` | `docs/howto/final-review.md` | 独立 Subagent（只读，未写过这批代码）：八个失败域走完，5 条 finding（F1 testing 口无失败路径 AC／F2 AC-04 与 pitfalls 残留 12／F3 记录分页与历史无断言／F4 截图证据门被削弱／F5 聊天时间格式） |
| T07 | passed | `3225320` | `docs/howto/final-review.md` | 独立补审（只读）：F3／F4／F5 闭合，F1／F2 部分闭合——F1 缺非回环第四条路径、F2 三处残留 12 |
| T07 | passed | `83b0e37` | `apps/api/src/tests/testing-demo-gate.test.ts` | F1／F2 收尾：AC-10 补第四条（非回环一律 404）并加测试；plan T02/T04 描述与 .visual/demo-day.md 第四轮补遗的 12 一并改 13 并标已被替换。API 197 通过 5 跳过 |

## 回修

| 日期 | 用户原话 | 状态 | 改动或去向 | 提交 |
| --- | --- | --- | --- | --- |
| 2026-12-01 | 「今天已判定」按代码改成 13 条，不改代码 | 做了 | AC-02／AC-04 断言与原文改 13，代码未动 | 320fad2 / 3225320 |
| 2026-12-01 | demo-day 补一句「无上传的到期任务在截止时自动生成 0 分不合格记录，计入今天已判定」，原行标「已被替换」 | 做了 | .visual/demo-day.md 新增「无上传到期任务的判定」小节，三处旧行标已被替换 | 320fad2 / 83b0e37（.visual 不入库） |
| 2026-12-01 | 列出这一条在截图里和 Figma 帧对不上的地方，每处一行，写进 demo-day 和 plan，不改 Figma | 做了 | 四处：审核队列多一行、林嘉言多一条已读判定通知、今日门店南湖午间「逾期 · 0 分」、看板本周/本月数字 | 320fad2 |
| 2026-12-01 | 残留的全量机器门先用 proc.mjs status 确认再停掉，查槽位 1 端口没有监听 | 做了 | 该次门已自行跑完；proc.mjs status 无本会话登记进程，3110/3111/3112 无监听；3018/3019 属非登记进程，只报告不动 | — |
| 2026-12-01 | 断言改完以后，在最终审查前重跑一次全量机器门 | 做了 | 6 门在最终代码上全通过（见证据表） | 83b0e37 |
| 2026-12-01 | task-scheduler.ts:389 与 ai-review-queue.ts:88 的 created_at 一并改成注入的时钟 | 做了 | 两处 INSERT 显式写 created_at，取 this.clock.now() | 320fad2 |
| 2026-12-01 | clock-production-binding.test.ts 把这两张表也加进去比对 | 做了 | 新增「日程指派建任务」「AI 上传建作业」两个用例，六表齐 | 320fad2 |

## 决策与偏差

- 2026-12-01 开单调查：测试槽目前没有时钟，e2e 用真实时间，只有 API 单测用 DI 固定时钟。要「走正常接口」造固定 11-24 15:20 并与帧匹配，必须给 e2e harness 接测试时钟（复用 DI 令牌，生产不变）——本单元关键做法，批准时确认。
- 2026-12-01：真正写入面是 `tests/mobile/demo-screenshot-data.ts` + `demo-screenshots.spec.ts`，不只是 41 行 wrapper。
- 2026-12-01：停用变体「12:10」与代码语义冲突，改为 09:30 后 11:30 前停用得 2/2（替代表 T1）。
- 2026-12-01：未读终值管理员 5/陈 2/周 2/林 0（第五批检查点 1 回修给陈晓宁加了 15:20 未读聊天，非早先的 1）。
- 2026-12-01：demo 默认输出目录指向已归档 FW-049 evidence（已删），改到 `.visual/` 下新目录。
- 2026-12-01：管理员回复已由 FW-050 开放，demo-day「接口可生成性」表该条已过时；15:20 许嘉诚回复与 13:18 桂花巷聊天可经接口造。
- 2026-12-01 用户批准（原话「批准，然后直接去开新会话实施」）：本线逐单元归档——前一单元 verified 后先 Promote 并归档、工作树干净，再开下一单元会话；不沿用 relay.md「中间单元不归档、线尾批量归档」默认。线尾 FW-053 为方式 A，交接后等用户验收再归档。
- 2026-12-01 停（卡在哪）：T01 开工前只读调查（两个独立 Subagent + 主 Agent 复核代码行）发现 AC-05 的做法与代码冲突。`apps/api/src/queries/task-review-query.ts:18,22` 用 SQL `now()` 划「今天已判定」窗口；`apps/api/src/db/base-schema.ts:21` 的 `createdAt()` 是 DB `defaultNow()`，而 `evidence.controller.ts:200,208`、`task-decisions.ts:203,211`、`chat.controller.ts:143`、`services/notifications.ts:19,133` 四处 INSERT 都不传 `created_at`。前者使 AC-04「今天已判定 12」在锚定 11-24 时恒为 0，后者使 AC-03 的聊天 14:42/14:47/15:20、通知时刻与记录详情「创建时间」全部落在真实运行日，替代表 T4「时钟按日推进逐日产生历史」在这四张表上不成立。`dashboard.controller.ts:45,76` 与 `inspection.controller.ts:104` 的裸 `new Date()` 可由 e2e 进程替换全局 Date 覆盖，不需动生产代码。
- 2026-12-01 停（要用户定什么）：是否允许把「时间来源」统一到已注入的时钟——`task-review-query.ts` 的 `now()` 改入参（调用方 `task-review.controller.ts` 已注入时钟）、上述四处 INSERT 显式写 `created_at`、`services/notifications.ts` 增一个 `now` 入参并由 `chat.controller.ts`/`ai-review-queue.ts`/`task-decisions.ts`/`notifications.ts` 内部调用方传入，共约 6 个生产文件。生产 `app.module.ts` 绑定仍是真实时间、无新配置键、无 schema 变化、无对外字段变化，生产行为不变；但这超出本单元「仅 e2e harness」的写入面，按内核第 4/7 节须用户批准后才动。
- 2026-12-01 停（可选项和倾向）：A（倾向）批准上述 6 文件时间来源统一，e2e 侧用 `--import` preload 替换全局 Date（`app.module.ts` 一行不改，仿 `tests/e2e/fake-ai-failure.mjs`），AC-02～AC-05 全部可客观取证；B 只锚全局 Date，把 AC-03 的聊天/通知时刻降级为「条数与顺序」、记录详情创建时间不断言——要改已批准 AC，且步骤五拼图上时刻会露馅；C 本单元只做不依赖历史时刻的部分（组织/门店/模板/方案/今日状态/汇总/未读数），聊天与通知时刻另开单元——AC-02/AC-03 部分不达成，FW-053 拿不到完整截图。
- 2026-12-01 调查备注（不阻塞，T02 执行时按此办）：fake AI 结论恒等于店长自评（`ai-review-queue.ts:221` + `ai/fake.ts:7`），永远产不出 `rework`；demo-day 的「客区清洁 1 项 AI 打回」改由管理员 `POST /tasks/:taskId/items/:itemId/decision {result:'rework'}` 产生，可观察状态、通知类型与 67 分结果一致，属 T2 范围内的实现选择。另：`--fake-ai-failure` 只对 prompt 字面等于 `FW-031 fake model failure` 的标准生效，4 条标准里要留一条给它；重试退避依赖时钟前进，时钟不能只冻结不推进。
- 2026-12-01 用户裁决：选 A 并批准扩范围（原话与四条附加条件已抄进 spec「批准记录」）。服务端时间来源统一按 spec「结构与契约」列出的文件执行；AC-05 改写、新增 AC-09（生产仍绑真实时间的测试）。坑记 `docs/pitfalls.md`，首次记录 FW-052。
- 2026-12-01 用户裁决（AC-02）：「今天已判定」按代码改 13 条、不改代码；demo-day 原「南湖午间不判定」锚点作废，已补「无上传的到期任务在截止时自动生成 0 分不合格记录，计入今天已判定」并把原行标已被替换。原话见 spec「批准记录」。
- 2026-12-01 帧差异（不改 Figma，已同步写入 `.visual/demo-day.md`「无上传到期任务的判定」）：审核队列「今天已判定」多出一行——南湖店 · 午间运营巡检（模板 午间运营）· 林嘉言 · 不合格 · 0 分 · 「判定于 11月24日 13:00」，帧 `661:4358` 只列 12 行。
- 2026-12-01 帧差异：林嘉言多出一条「巡检已判定」通知，11月24日 13:00:05 · 「不合格 · 0 分」· **已读**（15:19 全部已读，未读数仍 0），帧 `663:4776` 系列未画该行。
- 2026-12-01 帧差异：今日门店南湖店「午间运营巡检」行显示「逾期」＋「11:30–13:00 · 0 分」，帧 `527:1108`/`538:7514`/`571:2233` 该行无分数。
- 2026-12-01 帧差异：看板按真实聚合——本周合计 42/30/71%/逾期 4/平均 91（稿 42/28/67%/6/90）、南湖 14/9/64%/2/85（稿 14/8/57%/3/86）；本月合计 504/30/6%/逾期 466/平均 ≈6.5（稿 504/452/90%/31/87；历史日 AI 处理时序略有浮动）、南湖 168/9/5%/156/5.7（稿 168/145/86%/11/84）。本月偏差主因是历史日每任务只造 1 条上传（AC-02 只要求每日有记录），属 spec 非目标「不追求看板数字逐位相等」。
- 2026-12-01 事实更正（用户提示的「提交于」回退）：`review-queue-screen.tsx:47-49` 只在**待处理**态用 `submittedAt ?? uploadedAt ?? createdAt`；南湖午间已判定，走的是「判定于」。两处 `created_at` 仍按批准接了注入时钟。
- 2026-12-01 实现选择：fake AI 结论恒等于自评、产不出 rework，改由管理员判定接口产生打回。条件 4 核对结论：通知 payload 无 actor、记录详情 reviews 表无写入路径恒空、审核详情「打回理由」不 join 操作人、店长契约无理由字段——代码与稿都不区分打回来源，无可见差异。
- 2026-12-01 实现选择：桂花巷下午冷柜留「货架补货」未上传。三项全传会被 `dashboard-query.ts:36` 判为 submitted，与「进行中 3」冲突；门封改先传（14:40:30）再 15:04 打回。
- 2026-12-01 实现选择：客区清洁留「湿滑地面提示」未上传，顾客通道 13:10 打回后 13:25 重传通过，得 2 通过/3 项＝67 分且任务逾期；判定落在 14:00:05 而非稿上的 15:00（有打回时 decidedAt 取 now）。
- 2026-12-01 实现选择：停用变体改为同一时间线上的第二个组织（后缀 `+v`）。一个 API 进程只有一个时钟，不能倒回重跑；南湖 10:00 停用、10:01 tick 后保留 2 个已提交任务。
- 2026-12-01 实现选择：演示模式用 preload 停用后台 60 秒调度 interval，只允许显式 `/testing/clock/tick`，否则判定会落在随机时刻保持。
- 2026-12-01 追加批准：`task-scheduler.ts` 的 `inspection_tasks` 与 `ai-review-queue.ts` 的 `ai_review_jobs` 两处 INSERT 显式写 `created_at`；`clock-production-binding.test.ts` 扩到六张表比对。
- 2026-12-01 帧差异（最终审查 F5，未修）：聊天气泡时间格式与帧不符：`chat-message-row.tsx:28` 用无 locale／无 timeZone 的 `toLocaleString()`，截图实际显示 `11/24/2026, 2:42:00 PM`，而稿要求中文格式；且随宿主时区漂移。修在 `apps/mobile`，超出本单元批准写入面，待用户裁决（最终审查 F5）。
