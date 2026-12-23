# Mobile 全部页面按 r2/B 定稿还原 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`descoped`
- 归档状态：`archived`
- 当前任务：无
- 阻塞：无
- 下一步：无。AC-08 未满足、审图打回；Mobile 视觉改按 Figma 唯一来源重做（见「决策与偏差」2026-11-27 最后两行）

只动 `apps/mobile/`（组件、`global.css`、`app/_layout.tsx`）和必要时的 `tests/mobile/`；不动 `apps/api`、`packages/shared`、`apps/web`、`packages/tokens/tokens.css`。截图用测试槽，不碰开发库。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 色值与基础：`apps/mobile/global.css` 覆盖旧 `--fw-*` 变量为 AC-02 色值；核对 `MobileText`、按钮、标签的字重与圆角照 `b.css` | `done` | AC-02、AC-03 |
| T02 | 店长今日待巡、拍照页照 r2/B 01、02 | `done` | AC-01、AC-06 |
| T03 | 店长记录列表、记录详情、聊天、通知、我的 | `done` | AC-01 |
| T04 | 管理员今日、审核队列、审核详情照 r2/B 03、04 及 design/pages | `done` | AC-01、AC-06 |
| T05 | 管理员看板、通知、我的；管理配置七页 | `done` | AC-01、AC-04 |
| T06 | 公共页三页；删除 `__design-samples` | `done` | AC-04、AC-05 |
| T07 | 最终代码审查：全量机器门（`python scripts/gate.py`）后派审查；390/360 截图并排 | `blocked` | AC-07、AC-08 |

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 | passed | `python scripts/gate.py mobile-types mobile-lint` | `apps/mobile/mobile-tokens.json` | 类型检查与 lint 通过；Mobile 色板映射置于应用本地，保留共享 Web token。 |
| T02 | passed | `python scripts/gate.py mobile-types mobile-lint` | `apps/mobile/components/mobile/today-screen.styles.ts` | 门通过；今日主卡用白底、细边框与样稿控制圆角。接口没有首页照片来源，沿用 AC-06。 |
| T03 | passed | `python scripts/gate.py mobile-types mobile-lint` | `apps/mobile/components/mobile/notification-inbox-screen.tsx` | 门通过；店长其他页面按样稿统一边距与标题尺寸，保留原有导航和交互。 |
| T04 | passed | `python scripts/gate.py mobile-types mobile-lint` | `apps/mobile/components/mobile/admin/admin-today-screen.tsx` | 门通过；无照片来源的管理员门店卡为同尺寸白底细边框占位，审核详情保留现有证据照片读取。 |
| T05 | passed | `python scripts/gate.py mobile-types mobile-lint` | `apps/mobile/components/mobile/admin/admin-home-screen.tsx` | 门通过；管理配置七个入口保留原有接口和表单行为。 |
| T06 | passed | `python scripts/gate.py mobile-types mobile-lint` | `apps/mobile/components/mobile/auth-brand.tsx` | 门通过；登录标题断言专项 E2E 1/1 通过。`app/__design-samples.tsx` 和 Stack.Screen 已移除。 |
| T06 | passed | `pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/mobile-inspection.spec.ts --grep '店长登录、重启保持登录、查看我的并退出' --reporter=line` | `tests/mobile/mobile-inspection.spec.ts` | 认证保持登录和退出测试通过；测试使用 FW_SLOT=1。 |
| T07 | passed | `python scripts/gate.py` | `.git/workflow/gate.json` | 六道机器门全部通过；Mobile E2E 45 项通过、截图路由用例 1 项按配置跳过；Web 基线 40 项通过门禁判定。 |
| T07 | passed | 独立 Subagent；按 `docs/howto/final-review.md` 审查完整差异 | `docs/work/FW-049-mobile-restore-r2b/spec.md`、`plan.md`、完整 diff | 八个失败域未发现代码风险；AC-07 交接说明漏项已补齐。复核仍指出 AC-08 截图未提供，因此 T07 继续进行中。 |
| T07 | blocked | `node scripts/dev/mobile-screenshots.mjs --slot 1 --data demo`；`python scripts/gate.py mobile-types mobile-lint` | `docs/work/FW-049-mobile-restore-r2b/evidence/ac08/` | 23 页均有 390/360 截图和对应样稿；Claude 审图打回（见「决策与偏差」2026-11-27），AC-08 未满足。截图脚本演示数据模式提交为 `29c46cf`。 |

## 交接

- 和讨论时不一样的：登录页按样稿将标题从「开始巡检」改为「登录」，增加品牌标和占位文案，清空预填演示账号/密码；管理员首页按样稿将标题从「管理配置」改为「管理」；六个管理配置子页补充样稿品牌行、标题和摘要。对应 Mobile E2E 标题断言已同步更新。
- 需要你测的：无。单元按 `descoped` 归档，视觉验收转到 Figma 流程。

## 回修

| 日期 | 用户原话 | 状态 | 改动或去向 | 提交 |
| --- | --- | --- | --- | --- |

## 决策与偏差

- 2026-11-27：AC-01 登录页样稿标题为「登录」，与既有「开始巡检」不一致。按 AC-07 保留所有 testID 和操作，仅更新 7 处既有 Mobile E2E 标题断言；登录页输入框恢复为空并使用样稿占位文案，不在产品界面预填演示凭据。
- 2026-11-27：全量 Mobile E2E 发现管理员管理首页按样稿将标题从「管理配置」改为「管理」，导致测试夹具按旧标题定位失败。按 AC-07 将 4 处定位断言同步为样稿文案，保留导航、testID 与操作。
- 2026-11-27：最终审查发现六个管理配置子页缺少样稿中的品牌行与标题摘要层级。共享 AdminPage 的 route 头部改为品牌行、标题和摘要，六页传入对应样稿标签，模板编辑与原有业务行为保留。
- 2026-11-27：复核标题与样稿不一致，六页主标题按样稿命名；摘要使用当前 API 计数或样稿描述，避免伪造今日任务数量。
- 2026-11-27：配置页头部保留现有「返回」操作并放入品牌行，页面仍可按测试与既有调用返回管理首页。
- 2026-11-27：门店管理入口无障碍名称按样稿明确为「门店管理」，避免与账号表单中的「门店」字段同名，保留现有 testID。
- 2026-11-27：AI 标准管理入口无障碍名称按样稿明确为「AI 标准」，避免与模板表单的「AI 审核标准」字段同名，保留现有 testID。
- 2026-11-27：全量机器门通过。AC-08 截图仍待补齐；现有 `tests/mobile/screenshot-routes.spec.ts` 通过 E2E fixture 准备数据，不能用于该 AC。下一步需使用测试槽的默认演示数据，并经正常日程 API 创建与清理临时今日任务后生成 390/360 对照图。
- 2026-11-27 上一次尝试（Claude 直接改）被用户判定偏离 r2/B：把「antd」当成组件风格，加了蓝色实底主卡、全局字重 700、按任务切分的进度条、拍照页灰底信息块。快照在本地分支 `ref/claude-mobile-attempt`（不合并）。
- 可从该分支参考的：保留 testID 与文案的方式、超 400 行时拆 `*.styles.ts`、登录与找回密码品牌页头、记录列表与通知行、`global.css` 覆盖旧变量。不可照搬：`today-screen`、`admin-today-screen` 的主卡，`task-item-card` 信息块，`MobileText` 默认字重。
- 该尝试跑全量 Mobile E2E 时撞到的测试依赖（照样稿改时要避开）：门店名必须是独立文本节点（测试按门店名精确匹配）；通知铃铛要显示未读数字，不能只有红点；管理首页入口的无障碍标签不能和表单字段重名（如「门店」）；当前检查项高亮边框 2px；`today-resume-task` 高 48、宽不小于 44；`mobile-inspection.spec` 断言「状态：X」文案。
- 机器门节奏：每个任务只跑 `mobile-types`、`mobile-lint` 和截图；定向 E2E 只在改到对应页时跑一次；全量 Mobile E2E 只在 T07 跑。prettier 只格式化本任务改的文件，不整目录格式化。
- 2026-11-27 Claude 审 AC-08 的 23 页拼图（样稿 | 390 | 360，只截首屏），打回。共享层：标题字重代码写 700、渲染是常规体（T01 证据只有类型检查和 lint）；`mobile-tokens.json` 的 secondary 是 `#F5F5F5`/`#595959`，次级按钮像禁用，审核详情「不合格」也变灰；accent 映射成变更紫 `#722ED1`，Logo 圆点和「返回登录」变紫。页面：管理配置六页每卡堆两三个大灰按钮（样稿只画了列表态，编辑、停用、重置、批量没有设计）；日程方案样稿画的是今日时窗，页面实际是方案增删改；管理员今日门店名截断、「0 / 1」折行；管理首页丢说明行。数据：演示模式只建了一个 00:00～00:00 的「开店检查」方案，今日 1 项、待审 0、AI 标准 0、照片为灰块，不是 AC-08 要的典型一天。
- 2026-11-27 用户决定：Mobile 视觉改用 Figma 作唯一来源重做，oil-ui-pro 用于在 B 上比 2～3 套亮色主题、补状态设计和盲评；本单元 `descoped` 归档，`8a9998b`（统一 Mobile token、去掉旧 `--fw-*` 用法）与 `29c46cf`（截图演示数据模式）保留作底子，AC-08 与上面的审图问题转入新流程。拼图移到 `.visual/baseline/fw049-ac08/` 作重做前的对照。
