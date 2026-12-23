# 日程时窗加任务名

> ID：`FW-051`
>
> 状态：`approved`

## 目标

日程任务有独立任务名：管理员在 Mobile/Web 时窗编辑里给每条任务起名（不填默认模板名），today、records、review/tasks、dashboard/today 四类响应都带任务名，为视觉还原（任务名主标题、模板名副行）备好字段。

## 非目标

- 不改任何页面上任务名的显示排版（主标题/副行留给 FW-053 与步骤六）。
- 不改时间窗、跨零点、任务生成与同步的既有规则。
- 不引入任务名搜索、排序或按名聚合。

## 验收标准

- AC-01（`用户要求`）：`schedule_tasks` 与 `inspection_tasks` 各新增任务名列；迁移把两张表的存量行回填为对应模板名；每日生成任务时把方案任务名写入 `inspection_tasks` 快照。
- AC-02（`用户要求`）：`POST /api/admin/schedules` 与 `PUT /api/admin/schedules/:id` 的 `days[].tasks[]` 接受可选 `name`（trim 后 1–50 字）；缺省或空白取所选模板名；方案读取响应（GET/POST/PUT）任务条目回带 `name`。
- AC-03（`用户要求`）：`GET /api/inspector/today` 的 `tasks[]`、`GET /api/inspector/inspections` 的 `items[]`、`GET /api/review/tasks` 数组元素、`GET /api/dashboard/today` 的 `tasks[]` 均带 `name`；无关联任务的巡检记录（`task_id` 空）`name` 回退为模板名。
- AC-04（`用户要求`）：日程变更同步当天任务时，尚未开始且无巡检记录的任务更新任务名快照，已开始任务保留原快照；任务名不进入去重签名 `templateId|startsAt|dueAt`，单独改名不触发任务删建。
- AC-05（`用户要求`）：Mobile 时窗编辑页 `schedules-screen.tsx` 每条任务行在选模板控件前加「任务名」文本输入框，样式照现有表单；新建任务行默认填所选模板名、可改；保存经共享 schema 校验。
- AC-06（`用户要求`）：Web `schedule-days-editor.tsx` 每条任务行在选模板前加任务名输入框，行为同 AC-05。
- AC-07（`用户要求`）：任务名超 50 字返回 400 `VALIDATION_FAILED`；店长调用日程管理接口仍 403、跨商家资源仍 404（既有失败与越权路径不因新字段改变）。
- AC-08（`用户要求`）：Mobile `tests/mobile/admin-schedules.spec.ts` 与 Web `tests/web/schedules.spec.ts` 各有一条任务名用例（填名保存回带该名、不填回带模板名）；契约 e2e 路由覆盖含新字段；既有钉死任务三字段形状的断言随契约更新，`web-baseline` 基线脚本同步后机器门通过。

## 验收方式

`B Agent 验收`

契约 e2e（`apps/api/src/tests/contract.e2e.test.ts`）+ Mobile/Web 各一条用例取证；失败与越权路径（AC-07）用仓库内 API 测试取证。

## 结构与契约

- `schedule_tasks` 新增 `name text NOT NULL`（迁移 `0019` 回填模板名）→ AC-01
- `inspection_tasks` 新增 `name text NOT NULL`（迁移 `0019` 回填模板名，生成时写快照）→ AC-01、AC-03
- 迁移文件 `apps/api/drizzle/0019_fw051_schedule_task_name.sql`（硬线路径）→ AC-01
- `scheduleTaskSchema`/`ScheduleTask` 增可选 `name`；`PlannedScheduleTask` 与 `planFor` 输出增 `name` → AC-02、AC-04
- 方案响应 `adminScheduleSchema` 任务条目带 `name` → AC-02
- `inspectorTodayTaskSchema`、`inspectorRecordSchema`、`taskReviewSchema`、`adminTodayTaskSchema` 增 `name` → AC-03
- `databaseConstraints` 声明清单同步两表新列 → AC-01
- 无新增配置键。

## 涉及的当前事实

- `specs/schedules.md`「日程方案」：任务可带独立任务名，缺省模板名
- `specs/schedules.md`「接口」：POST/PUT 收 `name`，方案响应带 `name`
- `specs/schedules.md`「数据契约（归档时再生成）」：两表加 `name`
- `specs/inspection.md`「接口」：today/records/review/dashboard 响应带任务名
- `specs/inspection.md`「数据结构」：`schedule_tasks`/`inspection_tasks` 列
- `specs/mobile-admin.md`「入口与配置」：时窗编辑任务行加任务名输入

## 依赖

- 无

## 批准记录

- 批准依据：用户原话「批准，然后直接去开新会话实施」（2026-12-01 批准 FW-051～FW-053 接力线全线 spec，含开单所列 8 项拍板点）
- 批准时间：`2026-12-01`
- 特殊授权：线内本地提交（不推送）
- 归档产物：无

- 接力探针：`2026-12-01`：commit-msg 钩子已启用（`core.hooksPath scripts/hooks`，样例信息直接执行退出 0）；执行器为 Codex 桌面版（`create_thread` 默认弹审批，由用户点）；`--env-keys` 0 缺失；改为用户手动的：无