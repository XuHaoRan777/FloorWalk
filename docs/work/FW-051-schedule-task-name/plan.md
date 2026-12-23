# 日程时窗加任务名 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：无（已归档）
- 阻塞：无
- 下一步：无；接力下游 FW-052

Preflight：动 `packages/shared`（契约/纯函数）、`apps/api`（迁移/控制器/查询/调度）、`apps/mobile` 与 `apps/web` 时窗编辑、`tests/mobile` 与 `tests/web`、`scripts/e2e-gates.mjs` 基线。迁移 0019 加列前只读统计 `schedule_tasks`/`inspection_tasks` 行数确认回填范围。后端与槽位可起（`proc.mjs`）。命中硬线 `packages/shared/src/contract/*`、`apps/api/drizzle/*`，提交带「硬线：」行。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 先行结构：迁移 0019 两表加 `name` + 回填、drizzle 镜像、共享 `scheduleTaskSchema`/`PlannedScheduleTask`/四响应 schema 加 `name`、`planFor` 传 `name` | `done` | 无，机器门 |
| T02 | 日程接口与同步：POST/PUT 收 `name` 缺省模板名、方案响应回带、未开始任务改名更新快照、失败与越权路径 | `done` | AC-01、AC-02、AC-04、AC-07：`schedules.test.ts`、`contract.e2e.test.ts` |
| T03 | 四类响应带任务名：today/records/review/dashboard 序列化加 `name`、无任务记录回退模板名 | `done` | AC-03：`contract.e2e.test.ts` 及对应 API 测试 |
| T04 | Mobile 时窗任务名输入框 + 一条用例 | `done` | AC-05、AC-08（Mobile）：`tests/mobile/admin-schedules.spec.ts` |
| T05 | Web 时窗任务名输入框 + 一条用例 + `web-baseline` 基线同步 | `done` | AC-06、AC-08：`tests/web/schedules.spec.ts`、`web-baseline` |
| T06 | 最终代码审查 | `in_progress` | 全量机器门 + 独立审查 |

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 | passed | `pnpm --filter @libs/shared build`；`pnpm --filter @apps/api typecheck`；`FW_SLOT=1 pnpm --filter @apps/api test -- src/tests/schedule-plan.test.ts` | `apps/api/drizzle/0019_fw051_schedule_task_name.sql`、`packages/shared/src/schedule-plan.ts` | 迁移两表加 `name` 回填模板名并加非空约束；`planFor` 透传 `name`；4/4 通过。开发库回填范围 schedule_tasks=1、inspection_tasks=21。 |
| T02 | passed | `FW_SLOT=1 pnpm --filter @apps/api test -- src/tests/schedules.test.ts` | `apps/api/src/tests/schedules.test.ts` | 9/9：缺省/空白取模板名、方案响应回带、单独改名更新未开始快照且保留已开始快照、改名不删建（id 不变）、超 50 字 400 `VALIDATION_FAILED`、店长 403、跨商家 404。 |
| T05 | passed | `FW_SLOT=3 pnpm exec playwright test --config=playwright.web.config.ts tests/web/schedules.spec.ts`；`python scripts/gate.py web-baseline` | `apps/web/src/components/console/schedule-days-editor.tsx`、`tests/web/schedules.spec.ts`、`scripts/e2e-gates.mjs` | 任务行模板前加任务名输入（受控 input，选模板默认填模板名）；AC-08 用例填名回带该名、不填回带模板名；web-baseline 基线同步 41/35/5/1 后全量通过。 |
| T04 | passed | `python scripts/gate.py mobile-types mobile-lint mobile-e2e`；`FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/admin-schedules.spec.ts` | `apps/mobile/components/mobile/admin/schedules-screen.tsx`、`tests/mobile/admin-schedules.spec.ts` | 任务行模板前加任务名输入，选模板默认填模板名（按 templateId 重挂载同步 @expo/ui 原生状态）；AC-08 用例填名回带该名、不填回带模板名；mobile-e2e 全量通过。读 expo-overview、expo-ui（SDK 58，@expo/ui 58.0.28）。 |
| T03 | passed | `FW_SLOT=1 pnpm --filter @apps/api test -- src/tests/records.test.ts`；`FW_SLOT=1 pnpm --filter @apps/api test`（全量） | `apps/api/src/controllers/records.controller.ts`、`apps/api/src/tests/contract.e2e.test.ts` | records 带 `name` 且无任务回退模板名；contract e2e 路由覆盖含 `name`；全量 API 183 passed、5 skipped。 |
| T06 | blocked | 独立 Subagent 审查 `git diff f5e6407..HEAD`（读 final-review.md/spec/plan） | `docs/work/FW-051-schedule-task-name/plan.md` | 独立 Subagent；八个失败域 + 逐条 AC 对照；3 finding：F1 阻塞（模板名无上限与 name≤50 响应/同步契约冲突）、F2 缺 0019 snapshot、F3 默认名逻辑两端重复。AC-07 失败路径证据为真实测试命令。 |
| T06-fix | passed | `FW_SLOT=1 pnpm --filter @apps/api test -- src/tests/schedules.test.ts src/tests/schedule-plan.test.ts`；`FW_SLOT=1 pnpm --filter @apps/api test`（全量）；Mobile/Web schedules spec | `packages/shared/src/contract/schedules.ts`、`apps/api/drizzle/meta/0019_snapshot.json` | F1/F2/F3 已修：schedule 10/10、plan 4/4、全量 API 185 passed/5 skipped、Mobile/Web schedules 各 2/2；待复核 finding。 |
| T06-re | passed | 独立 Subagent 复核 `git diff cca19a4..76ffc9c` | `docs/work/FW-051-schedule-task-name/plan.md` | 独立 Subagent；F1/F2/F3 已解决；新增非阻塞 N1（冻结超长默认名遇模板改名再保存被拒）。 |
| T06-n1 | passed | `FW_SLOT=1 pnpm --filter @apps/api test -- src/tests/schedules.test.ts src/tests/schedule-plan.test.ts` | `packages/shared/src/schedule-plan.ts`、`apps/api/src/tests/schedule-plan.test.ts` | N1 已修：schedule 10/10（含模板改名+再保存回归）、plan 6/6（含 helper 单测）；共享/API/Mobile/Web typecheck 通过。 |
| T06-n2 | passed | `FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/admin-schedules.spec.ts`；Mobile/API typecheck | `apps/mobile/components/mobile/admin/schedules-screen.tsx` | N2 已修：Mobile 任务名补 maxLength 与 Web 对齐；admin-schedules 2/2（默认填名不受影响）；typecheck 通过。 |
| T06-final | passed | 独立 Subagent 补审 `54a098c` | `docs/work/FW-051-schedule-task-name/plan.md` | 独立 Subagent；N2 已解决、范围干净、F1/F2/F3/N1/N2 均闭合；结论可进入 verified；残留非阻塞 N3（iOS 字素/UTF-16 计数）交用户定夺。 |
| T06-flaky | passed | `FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/records.spec.ts` | `tests/mobile/records.spec.ts` | 既有 load-more 竞态修复（非本单元引入）；records 5/5。 |
| T06-gate | passed | `python scripts/gate.py`（HEAD 20e5c98，指纹 971029503ff79d4d） | `docs/work/FW-051-schedule-task-name/plan.md` | docs/mobile-types/mobile-lint/mobile-e2e/web-baseline 全过；workflow 门红——模板一致性测试隔离根只拷 docs/scripts：FW-051 尚 active 时加 EX-001 超 active-units-max=3，归档后又因下游消费 packages/ 路径在隔离根缺失报 dependency-path。修复=归档本单元 + 测试补拷 packages 源码（e794c1e），复跑复绿。 |
| 归档 | passed | `python scripts/gate.py`（e794c1e 复跑全量）；`python scripts/validate_docs.py --downstream FW-051`；`--sync-backlog`；`--archive-gate` | `docs/specs/schedules.md`、`docs/specs/inspection.md`、`docs/specs/mobile-admin.md` | Promote 三规格；下游 FW-052/FW-053 消费路径在、字段一致；workflow 测试隔离修复后全门复绿；archive-gate 0 问题。 |

## 回修

| 日期 | 用户原话 | 状态 | 改动或去向 | 提交 |
| --- | --- | --- | --- | --- |

## 决策与偏差

- 2026-12-01 开单调查：四类响应读 `inspection_tasks`（非 `schedule_tasks`），中间隔 `planFor`→物化链；故 `inspection_tasks` 也需 `name` 快照列，否则任务名到不了四类响应（用户原话只提 `schedule_tasks`，此为必要补全，指向 AC-01/AC-03）。
- 2026-12-01：任务名不进去重签名，单独改名不删建任务；同步只更新未开始且无记录任务的快照（AC-04）。
- 2026-12-01：`web-baseline` 钉死 40/34/5/1 计数与身份，新增 Web 用例必须同步 `scripts/e2e-gates.mjs` 基线（AC-08）。
- 2026-12-01：既有 `toEqual` 三字段断言（mobile/web schedules spec、`schedule-plan.test.ts`、contract.e2e 路由覆盖）随契约更新为含 `name`，不保持旧形状。
- 2026-12-01：任务名长度上限取 50 字（用户未指定，开单拟定，批准时确认）；字段名统一 `name`（与 `.visual/step4.md` 的 `schedule_tasks.name` 一致）。
- 2026-12-01：Mobile 用例按现有 Expo Web Playwright 模式；任务名为文本输入非原生相机路径，不触发模拟器取证要求。
- 2026-12-01 T01：为让 `databaseConstraints` 声明清单同步两表新列（spec 结构节列出），迁移给两表 `name` 加非空 CHECK（`schedule_tasks_name_nonempty_check`/`inspection_tasks_name_nonempty_check`），与 `schedules.name is not blank` 既有模式一致，指向 AC-01/AC-02；`databaseConstraints.checks` 增两条对应声明。任务名快照缺失时以模板名兜底（生成 INSERT 与改名 UPDATE 用 COALESCE），与回填语义一致。
- 2026-12-01 最终审查（独立 Subagent）3 条 finding 修复：F1（阻塞）模板名无长度上限，响应/同步快照复用输入 max(50) 会在 >50 字模板名时 400/同步停摆——按 AC-02「缺省取模板名」把输入上限与响应/快照形状解耦（scheduleTaskSchema 去 max、scheduleDefinitionSchema 输入侧 refine 限 50、新增 scheduleDefinitionShapeSchema 供 readSchedule），保存时默认名交服务端解析，补超长模板名回归用例；此为落实已批准 AC，不改产品行为。F2 补 0019_snapshot.json。F3 默认名跟随模板逻辑抽到 @libs/shared 两端共用。
- 2026-12-01 复核（独立 Subagent）：F1/F2/F3 均解决；新增非阻塞 N1——模板改名后冻结的 >50 缺省名被 scheduleTaskNameForSave 误判为自定义名致再保存被输入上限拒。修复：>50 的名只能来自模板名缺省，helper 对「等于模板名或超输入上限」一律置缺省交服务端按当前模板名解析；抽 scheduleTaskNameMaxLength=50 常量；补 helper 单测与「模板改名+再保存」API 回归。此为落实 AC-02 缺省语义，不改产品行为。
- 2026-12-01 N1 复核（独立 Subagent）：N1 已解决；新增非阻塞 N2——Mobile 任务名 AdminField 无 maxLength，手输 >50 自定义名会被 helper 静默置缺省存成模板名。修复：Mobile 任务名补 maxLength={scheduleTaskNameMaxLength} 与 Web 对齐，输入层限长；校验提示串改由常量派生。两端输入均限 50 后，「>50 名只能来自模板名缺省」前提成立。
- 2026-12-01 最终复核（独立 Subagent，补审 54a098c）：N2 主路径已解决（maxLength 透传原生 TextInput、输入层截断、>50 缺省语义无损）；总体可进入 verified。残留非阻塞 N3：iOS 原生按字素簇计数、zod/helper 按 UTF-16，emoji/组合字符贴边可绕过限长被置缺省（修复前同源残留、非本次引入，中文门店巡检主场景概率极低）——计数单位统一属产品语义取舍，交用户定当场修或登记延后，不挡 verified。备查：Mobile 用例按本 plan 既有决策走 Expo Web（文本输入非原生相机路径），原生截断未模拟器取证。
- 2026-12-01 顺手修既有 flaky（非 FW-051 引入，阻塞 mobile-e2e 门）：records.spec.ts「记录详情」用无等待的 tight load-more 循环，点击快于加载即竞态失败（全量 3 跑 2 败）。改为每次点击后 expect 行数变化再继续，与同文件分页用例的等待模式一致；不放宽任何断言。records 5/5 通过。
- 2026-12-01 用户批准（原话「批准，然后直接去开新会话实施」）：本线逐单元归档——前一单元 verified 后先 Promote 并归档、工作树干净，再开下一单元会话；不沿用 relay.md「中间单元不归档、线尾批量归档」默认。线尾 FW-053 为方式 A，交接后等用户验收再归档。
