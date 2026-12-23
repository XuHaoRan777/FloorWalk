# Web 视觉步骤五（二）：首片「审核队列 + 审核详情」并排常驻 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：完成
- 阻塞：无
- 下一步：无

本轮用户决定：T05（Figma 参照）跳过，原因按用户要求记录为「用户决定不做」。

Preflight：写入面＝`apps/web/**`、`tests/web/**`、`tests/demo/web-screenshots.spec.ts`（P3 已批）。本轮还修正了 `scripts/e2e-gates.mjs`，使 web-baseline 遵从调用方显式 `FW_SLOT` 并使用对应报告目录；默认仍为槽 3。Web 测试及截图固定 `FW_SLOT=2`，Mobile 并行使用槽 1。FW-052 已归档（2026-12-01，a940a2e）；T03 复用 `tests/mobile/demo-day-script.ts`，并仅在 `FW055_WEB_SCREENSHOTS=1` 时由 demo 测试配置启用仓库内 demo clock 与 fake AI failure 预加载。T01/T02 调试截图用 `tests/web/fw055.spec.ts` 的 Playwright API 路由样例，未写入数据库；T03 的典型日造数与截图另行使用槽 2 demo fixture。本轮修正均已提交；T03 截图、四档 visual-check 和 T04 finding 已复核，当前进入 T06。T05 按用户决定跳过，不执行 Figma。

Claude 审图通道：本机 claude CLI 2.1.296 可用（C:\Users\29019\.local\bin\claude.exe），T04 用它审图；不可用时报告改由用户指定。

技能核对：oil-ui-pro `C:\Users\29019\.agents\skills\oil-ui-pro\SKILL.md` v0.34.10；已读 implementation.md、component.md、interaction-and-state.md、existing-project.md「从源头修改」、direction-workspace.md、workspace-data.md、workspace-interaction.md、visual-review.md（绝对路径均在 skill 目录下）；盲评派发按 `references/visual-review.md`，领域补充 `references/workspace-review.md` 由评审者读。Figma 官方远程 MCP（`generate_figma_design`）仅 T05 用；不用 figma-console-mcp。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 并排结构 + 单排页头 + 右面板上下排 + 任务名三处 + 自动定位（开发种子数据调试，典型一天 1440 可见） | `done` | AC-01/02/03（定位部分）：1440 调试截图 + 结构断言 |
| T02 | 交互闭环：自动前进、打回展开+反馈横幅、照片放大接线、看板下钻胶囊、缺照片原因、空/加载/失败态 | `done` | AC-03/04/05/06/07：状态截图 + 交互用例 |
| T03 | 截图证据：8 态 1440 + 1024/769/767 档 + 巡检沟通 Tab 1440/1024 + visual-check ×4 + tests/web 全量与基线 | `done` | AC-08/09/10/11：13 张截图与四档 visual-check；自动前进焦点通过；全量测试 43 通过、3 个基线失败、1 跳过，门禁确认基线一致 |
| T04 | 交接前自查：逐张对线框 12 帧 + decisions；盲评子 Agent；Claude 审图 | `done` | AC-12：旧发现已修复或按代码行为核实关闭 |
| T05 | Figma 参照抓取：generate_figma_design → 新页面「Web · 参照」，帧名带「参照」；记顺不顺与耗时（失败不挡归档） | `done` | 用户决定不做 |
| T06 | 最终代码审查 | `done` | 全量 `python scripts/gate.py` 一次 + 独立审查（docs/howto/final-review.md）；已到人工验收交接位 |

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 | `passed` | `pnpm --filter @apps/web typecheck` / `pnpm --filter @apps/web lint` / `FW_SLOT=2 pnpm exec playwright test --config=playwright.web.config.ts tests/web/fw055.spec.ts` | `docs/work/FW-055-web-review-slice/evidence/t01-typical-day-1440.png` | 1440 并排、默认首条待人工选择、任务名三处、分段队列与独立滚动结构通过。Playwright API 路由样例渲染，非槽 2 种子典型日数据。提交 `092979a`、`2e5f050`。 |
| T02 | `passed` | `pnpm --filter @apps/web typecheck` / `pnpm --filter @apps/web lint` / `FW_SLOT=2 pnpm exec playwright test --config=playwright.web.config.ts tests/web/fw055.spec.ts` / `FW_SLOT=2 pnpm exec playwright test --config=playwright.web.config.ts tests/web/console.spec.ts tests/web/task-review.spec.ts tests/web/dashboard.spec.ts` | `docs/work/FW-055-web-review-slice/evidence/t02-rework-expanded-1440.png`、`docs/work/FW-055-web-review-slice/evidence/t02-auto-advance-1440.png`、`docs/work/FW-055-web-review-slice/evidence/t02-queue-loading-1440.png`、`docs/work/FW-055-web-review-slice/evidence/t02-queue-empty-1440.png`、`docs/work/FW-055-web-review-slice/evidence/t02-queue-error-1440.png` | 打回焦点、Esc 收起与返回焦点、照片左右/原始尺寸/遮罩关闭与触发器焦点返回、反馈横幅、判完前进、缺照片提示、看板下钻清除、队列加载/空/失败通过；审核队列/详情/看板相关用例 10/10 通过。提交 `26f3f3a`、`6e0fdb8`。 |
| 回修 · 右栏分段 | `passed` | `pnpm --filter @apps/web typecheck` / `pnpm --filter @apps/web lint` / `$env:FW_SLOT='2'; pnpm exec playwright test --config=playwright.web.config.ts tests/web/fw055.spec.ts tests/web/chat.spec.ts tests/web/console.spec.ts` | `apps/web/src/components/console/review-detail.tsx`、`notification-target.tsx`、`chat-panel.tsx`、`segmented.tsx`、`tests/web/fw055.spec.ts`、`chat.spec.ts`、`console.spec.ts` | 13/13 通过；默认检查项、通知路径默认聊天、左右方向键与焦点、聊天草稿保留、切换期间不触发新的初始消息请求均通过。实现按 `Segmented` 现有 group/button/aria-pressed 语义。提交 `cd9941f`。 |
| 门禁修正 | `passed` | `FW_SLOT=2 pnpm exec playwright test --config=playwright.web.config.ts tests/web/chat.spec.ts --grep 'chat history, polling, visibility and admin replies'` / `FW_SLOT=2 pnpm exec playwright test --config=playwright.web.config.ts tests/web/ui-foundation.spec.ts --grep 'FW-041 AC-07 登录后五屏三宽截图'` / `python scripts/gate.py web-baseline` / `FW_SLOT=2 python scripts/gate.py workflow` | `.git/workflow/web-baseline.log` | chat 用例通过；ui-foundation 修正分段查找后仍在折叠账户菜单“退出登录”处超时，恢复 FW-054 P9 登记现象；槽 3 基线 45 项，41 passed、3 条登记失败、1 跳过；workflow 通过。两条 `console.spec.ts` 预期失败现已通过并从失败登记移除。提交 `bfb23eb`、`cef5714`。 |
| T04 自查 | `passed` | `人工逐张查看 T03 的 13 张 PNG，并对照 .visual/web/skeleton/A-1440.html、A-1024.html 与 .visual/web/decisions.md` | `docs/work/FW-055-web-review-slice/evidence/t03-*.png`、`.visual/web/skeleton/A-1440.html`、`.visual/web/skeleton/A-1024.html`、`.visual/web/decisions.md` | 8 态映射 ②-1/②-2/②-3/②-4/⑤-1/①-1/①-2；聊天两图按 2026-12-02 Tab 决定评估；1024/769/767 与 A-1024 和端约束卡核对。挡使用、难看均未见；窄档 1024/769/767 队列卡片与详情交界有轻微截断/重叠观感，记为小毛病，不重截。 |
| T04 盲评 | `passed` | `独立子 Agent 只查看 docs/work/FW-055-web-review-slice/evidence/t03-*.png` | `docs/work/FW-055-web-review-slice/evidence/t03-*.png` | 13 张；挡使用 0、难看 0；小毛病 1 项：1024/769/767 队列卡片下半部被详情层遮挡，静态截图无法判断该区域能否滚动。 |
| T04 Claude 审图 | `passed` | `claude --print --permission-mode plan <T03 截图审图提示>` / `FW_SLOT=2 pnpm exec playwright test --config=playwright.web.config.ts tests/web/fw055.spec.ts --grep '聊天图片按钮'` | `docs/work/FW-055-web-review-slice/evidence/t03-chat-tab-1440.png`、`docs/work/FW-055-web-review-slice/evidence/t03-chat-tab-1024.png` | 原审图难看项为聊天附件原生文件选择器英文文案，已按用户要求换成中文按钮并显示所选文件名，可访问名称清晰；新截图已重截并核对。原两项小毛病分别通过加载计数同步、读取失败态禁用队列行及审核操作修复，见 T04 回修复核证据。 |
| T04 回修复核 | `passed` | `FW_SLOT=2 pnpm exec playwright test --config=playwright.web.config.ts tests/web/fw055.spec.ts --grep '队列加载、空队列与读取失败状态'` / `FW_SLOT=2 FW055_WEB_SCREENSHOTS=1 pnpm exec playwright test --config=playwright.demo.config.ts tests/demo/web-screenshots.spec.ts --grep 'FW-055 T03'` / `逐张复看 1440、1024、769、767 与 T04 finding 对应截图` | `docs/work/FW-055-web-review-slice/evidence/t03-typical-day-1440.png`、`t03-typical-day-1024.png`、`t03-typical-day-769.png`、`t03-typical-day-767.png`、`t03-chat-tab-1440.png`、`t03-chat-tab-1024.png`、`t03-auto-advance-1440.png`、`t03-queue-loading-1440.png`、`t03-queue-error-1440.png`、`t03-visual-check.json` | 附件选择控件显示中文“添加图片”，原生英文不再出现；加载时顶栏和队列分段计数同步显示省略号；读取失败隐藏未知计数、禁用暂存任务行与已选任务的审核操作；错误提示恢复后入口可用。之前盲评提出的窄档队列行遮挡经核对是独立滚动区域（`.fw-review-queue { overflow: auto }`），可滚动取到完整行。视觉数据四档 `offPalette: []`、无页面横滚/裁切/重叠/弱标题/字体未载入/小触控目标；767 仅一条 `Toggle Sidebar` sr-only 可访问标签检查结果，已说明其视觉隐藏原因。截图共执行三次，首轮只因旧测试定位器失败，最后一轮产物为当前证据。 |
| T06 finding 复核准备 | `passed` | `FW_SLOT=2 pnpm exec playwright test --config=playwright.web.config.ts tests/web/console.spec.ts` | `tests/web/console.spec.ts` | 独立审查 finding：聊天附件标签断言未跟随可访问名称更新。改为核对「添加聊天图片」按钮；槽 2 文件套件 6/6 通过，待独立审查只复核该 finding。 |
| T06 独立审查 | `passed` | `独立 Subagent 审查完整差异，按 docs/howto/final-review.md 检查七失败域与 AC；提交 `7ce6c68` 后仅复核该 finding` | `docs/work/FW-055-web-review-slice/spec.md`、`docs/work/FW-055-web-review-slice/plan.md`、FW-055 完整差异 | 新会话 / 独立 Subagent。初审 1 条 P2：`console.spec.ts` 仍查旧聊天附件标签；提交 `7ce6c68` 更新定位器后复核关闭。认证与授权投影、越权与混淆代理、并发与幂等、数据解码与序列化、迁移与回滚、敏感数据与日志无相关变更；范围结构与文件职责未发现问题；AC-01～12 有实现与证据，AC-13 按用户决定跳过，AC-14 交接评估仍待填写。未改认证、支付、权限或外部回调语义。 |
| T06 槽位修正审查 | `passed` | `独立 Subagent 只读复核提交 116a4db 的 scripts/e2e-gates.mjs 与 docs/context/dev-environment.md` | `scripts/e2e-gates.mjs`、`docs/context/dev-environment.md` | 新会话 / 独立 Subagent。确认 Mobile E2E 固定槽 1、Web baseline 随显式 `FW_SLOT` 且默认槽 3；无门禁行为问题，文档与实现一致。 |
| T06 首轮全量门 | `failed` | `$env:FW_SLOT='2'; python scripts/gate.py` | `.git/workflow/mobile-e2e.log`、`.git/workflow/web-baseline.log`、`tests/web-results/mobile-slot-2/admin-dashboard-FW-034-AC-04-慢请求完成后仍能显示看板/error-context.md`、`tests/web-results/mobile-slot-2/admin-visual-evidence-FW-048-生成六页-390×844-设计稿对照证据/error-context.md`、`tests/web-results/slot-2/fw047-web-baseline.json` | 文档、workflow、Mobile typecheck/lint 通过。Mobile E2E（槽 2）48 通过/5 跳过/2 失败，失败为 FW-034 与 FW-048；相同两例在槽 1 定向复测 2/2 通过。Web baseline 42 通过/1 跳过/4 失败，除已有登记的 orgs、ui-foundation、users 外，task-review 新增失败。根因是全量 gate 将外层 `FW_SLOT=2` 同时传给 Mobile 与 Web，Mobile 数据污染槽 2 并干扰 Web baseline。提交 `116a4db` 后 Mobile gate 固定槽 1，Web baseline 仍用槽 2；全量门需在修正后的代码指纹重跑。
| T06 FW-031 测试适配 | `passed` | `FW_SLOT=2 pnpm exec playwright test --config=playwright.web.config.ts tests/web/task-review.spec.ts --grep 'FW-031 AC-01～04'` / `pnpm --filter @apps/web typecheck` | `tests/web/task-review.spec.ts` | 全量门新失败来自窄屏断言仍查询旧版页头节点。测试改为核对当前 `.fw-review-heading__topline` 中的操作项、80px 分数环和无横向溢出；定向用例第 3 轮 1/1 通过，Web typecheck 通过。finding 已由独立 Subagent 按 `docs/howto/final-review.md` 定点复核关闭。 |
| T06 finding 复核 | `passed` | `独立 Subagent 按 docs/howto/final-review.md 定点复核提交 adca19c` | `tests/web/task-review.spec.ts` | 新会话 / 独立 Subagent。核实窄屏断言改用当前 `.fw-review-heading__topline`，检查评分环 80px、水平/垂直边界、头部容器滚动宽度不溢出与 document 无横向溢出，finding 关闭。 |
| T06 修正后全量门 | `passed` | `$env:FW_SLOT='2'; python scripts/gate.py` | `.git/workflow/docs.log`、`.git/workflow/workflow.log`、`.git/workflow/mobile-types.log`、`.git/workflow/mobile-lint.log`、`.git/workflow/mobile-e2e.log`、`.git/workflow/web-baseline.log` | 门前 `git status --short` 为空，`node scripts/dev/proc.mjs status` 无运行服务，槽 1 的 API/Web/Metro 端口 3110/3111/3112 无监听。6/6 通过：docs、workflow、Mobile typecheck/lint、Mobile E2E（槽 1，50 passed、5 skipped）、Web baseline（槽 2，47 项，43 passed、3 个预期失败、1 个预期跳过）。Web 基线一致，FW-031 通过。HEAD `8e4d2c6`，代码指纹 `fa6871801208b414`。 |
| T03 | `passed` | `FW_SLOT=2 FW055_WEB_SCREENSHOTS=1 pnpm exec playwright test --config=playwright.demo.config.ts tests/demo/web-screenshots.spec.ts --grep 'FW-055 T03'` / `FW_SLOT=2 pnpm exec playwright test --config=playwright.web.config.ts tests/web` / `$env:FW_SLOT='2'; python scripts/gate.py web-baseline` | `docs/work/FW-055-web-review-slice/evidence/t03-typical-day-1440.png`、`docs/work/FW-055-web-review-slice/evidence/t03-typical-day-1024.png`、`docs/work/FW-055-web-review-slice/evidence/t03-typical-day-769.png`、`docs/work/FW-055-web-review-slice/evidence/t03-typical-day-767.png`、`docs/work/FW-055-web-review-slice/evidence/t03-chat-tab-1440.png`、`docs/work/FW-055-web-review-slice/evidence/t03-chat-tab-1024.png`、`docs/work/FW-055-web-review-slice/evidence/t03-queue-empty-1440.png`、`docs/work/FW-055-web-review-slice/evidence/t03-queue-loading-1440.png`、`docs/work/FW-055-web-review-slice/evidence/t03-queue-error-1440.png`、`docs/work/FW-055-web-review-slice/evidence/t03-rework-expanded-1440.png`、`docs/work/FW-055-web-review-slice/evidence/t03-auto-advance-1440.png`、`docs/work/FW-055-web-review-slice/evidence/t03-photo-lightbox-1440.png`、`docs/work/FW-055-web-review-slice/evidence/t03-dashboard-site-filter-1440.png`、`docs/work/FW-055-web-review-slice/evidence/t03-visual-check.json` | 截图运行 1/1 通过，已用满三轮，不重截；截图对应路径见下文。自动前进后新当前项焦点用例通过。全量测试 43 passed、3 个预期失败、1 个预期跳过；web-baseline 通过，报告“47 项，43 passed、3 个预期失败、1 个预期跳过”，耗时 473.8 秒。三个既有失败分别为 `orgs.spec.ts:130`、`ui-foundation.spec.ts:88`、`users.spec.ts:10`，均与基线一致。槽 2 demo 数据由全局 setup 重置。提交：窄屏元信息 `41f9679`，门禁槽位与计数 `bdb1657`；截图测试改动待本次 T03 文档提交。 |

| 回修 · 1024 队列 | `passed` | `FW_SLOT=2 FW055_WEB_SCREENSHOTS=1 pnpm exec playwright test --config=playwright.demo.config.ts tests/demo/web-screenshots.spec.ts --grep 'FW-055 T03'` | `docs/work/FW-055-web-review-slice/evidence/t03-typical-day-1024.png`、`docs/work/FW-055-web-review-slice/evidence/t03-chat-tab-1024.png`、`docs/work/FW-055-web-review-slice/evidence/t03-visual-check.json` | 1024～1200px 队列分配约 64% 工作区高度；截图断言确认前两张卡完整可见。一次截图运行 1/1 通过；visual-check 1024 输出 `hScroll:null`、`cutText:[]`、`overlap:[]`、`offPalette:[]`。同次旧档检查仅 767 有既有 `Toggle Sidebar` sr-only 标签报告，原因已记录在 T03 证据说明。 |
| 人工验收 | `passed` | `用户人工验收：悬停、整体观感、聊天发送都看过：没问题。` | `docs/work/FW-055-web-review-slice/plan.md` | 用户确认覆盖真鼠标悬停、整体观感和聊天发送；本句同时授权推送。 |
| 全量门首轮 | `failed` | `$env:FW_SLOT='2'; python scripts/gate.py` | `.git/workflow/mobile-e2e.log`、`.git/workflow/web-baseline.log` | docs、workflow、Mobile typecheck/lint、Web baseline 通过；Mobile E2E 49 通过、5 跳过、1 失败，失败为既有 FW-048 视觉证据用例内一条今日任务可见性断言。Web baseline 47 项通过基线规则。门禁未通过，不归档。 |
| FW-048 失败用例复测 | `passed` | `$env:FW_SLOT='1'; pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/admin-visual-evidence.spec.ts --grep 'FW-048 生成六页 390×844 设计稿对照证据'` | `tests/mobile/admin-visual-evidence.spec.ts` | 1/1 通过，表明首轮门禁红项间歇出现；仍需重新跑全量门确认稳定状态。 |
| 归档全量门 | `passed` | `$env:FW_SLOT='2'; python scripts/gate.py` | `.git/workflow/docs.log`、`.git/workflow/workflow.log`、`.git/workflow/mobile-types.log`、`.git/workflow/mobile-lint.log`、`.git/workflow/mobile-e2e.log`、`.git/workflow/web-baseline.log` | 6/6 通过；Mobile E2E 槽 1 为 50 passed、5 skipped；Web baseline 槽 2 为 47 项，43 passed、3 个已登记预期失败、1 个预期跳过；当前代码指纹 `4754f8c7ba62b151`。门禁运行时 `proc.mjs status` 为空且开发/槽位端口无监听。 |

## 交接

- 和讨论时不一样的：T05 Figma 参照按用户决定跳过；外壳调色板、聊天附件中文化、紧凑详情头部三处修正及加载/错误态两项小毛病均已落实，详见下方提交记录。
- 需要你测的：已验收。用户原话「悬停、整体观感、聊天发送都看过：没问题。」
- 代码当稿这条路值不值：（AC-14）FW-054 的线框到对照页、FW-055 的对照页到首片均有可追溯的实现与验收记录；FW-055 本轮从 `20:31:13` 开工至 `22:38:48 +08:00` 交接，历时 2 小时 07 分 35 秒，其中约 41 分钟到 T04/T06 开始前，后续由三处修正、审查和全量门占用。FW-054 草稿记录讨论完成时间为 2026-12-01 13:23，但没有各阶段起止打点，无法量化线框和对照页单独耗时。实现中最需要现场校准的是聊天附件的本地化控件、窄档详情头部密度与外壳变量作用域，后两项由截图/visual-check 发现，前一项由审图发现。代码当稿省去 Figma 设计稿到代码的逐项映射和跨工具同步成本，且实现状态可直接运行测试；代价是静态截图不足以确认真实悬停手感和整体观感，Figma 参照页本单元按用户决定未制作，无法对两条路径的工时作数值对比。

## 回修

| 日期 | 用户原话 | 状态 | 改动或去向 | 提交 |
| --- | --- | --- | --- | --- |
| 2026-12-02 | A 右栏切 Tab | 做了 | 按本次详细要求更新 AC-01、决策日志与右栏/聊天通知路径 | `cd9941f` |
| 2026-12-02 | 外壳配色没改到：上一轮四档 visual-check 输出和再上一轮逐字相同，侧栏、顶栏还是 #F2F5FB 底、#202944 文字。原因是新变量层只在 .fw-web-next 作用域里生效（theme.css:81），外壳在作用域外。让控制台外壳也用新变量层（把作用域挂到控制台根上，或者给外壳单独接上新变量），旧的钴蓝值不能再出现在控制台里。改完重跑四档 visual-check，offPalette 里只能剩有理由保留的（写明理由）。 | 做了 | 控制台根接入 `.fw-web-next`；四档 `offPalette` 均为空 | `9be8041` |
| 2026-12-02 | 聊天附件控件：浏览器原生的「Choose File / No file chosen」换成中文按钮，比如「添加图片」，原生 input 藏起来，用按钮触发，选了文件后显示文件名，可访问名称写清楚。这是本地化修正，不算改产品，用户已授权。 | 做了 | 隐藏原生 input，中文按钮触发选图，展示文件名和清晰的按钮名称 | `2f57a87` |
| 2026-12-02 | 右栏头部：空分数环（显示「—」）占了右上角 160px，「草稿」标签和刷新按钮悬在环左上，「返回队列」挤到第二行，检查项被压到页面中线以下。按 oil-ui-pro 的 references/workspace-data.md、direction-workspace.md 收紧：1440 并排时头部控制在两行左右，分数环缩小，返回、标题、状态、刷新排在一起；具体排法你定，写理由。窄档照同样规则。 | 做了 | 返回/标题/状态/刷新/80px 分数环同列，门店与任务元信息置于次行；密度按工作区规则紧凑呈现，减少头部占高，让首屏更多检查项可见。更新 Web 控制台规格 | `441fc96` |
| 2026-12-02 | 加载态「待我处理 …」和队列计数 0 不一致 | 做了 | 加载计数同步为省略号 | `af8c8ca` |
| 2026-12-02 | 读取失败时详情按钮仍呈可点样式；待我处理数显示“—” | 做了 | 隐藏未知计数并禁用暂存队列行与已选任务审核操作；队列恢复后重新启用 | `af8c8ca`、`6bb4f45` |

## 决策与偏差

- 2026-12-02 本轮起止：开工 `20:31:13 +08:00`；交接 `22:40:48 +08:00`。累计 2 小时 09 分 35 秒；T04 于本轮修复 finding 后清零，T06 独立审查及 6 项全量机器门通过后交接，单元保持 active、不归档。
- T05：用户决定不做，跳过 Figma 参照。
- 右栏头部排法：首行并排返回入口、任务名、状态、刷新与 80px 分数环；门店/任务元信息在次行。工作区参考要求把连续处理的判断内容和下一步操作留在首屏、避免重复指标占出大块空间；缩小空分数环并收拢控制区可释放首屏检查项空间，窄档沿用紧凑头部。
- 本轮提交：控制台外壳变量作用域 `9be8041`；聊天附件中文控件 `2f57a87`；审核头部紧凑布局 `441fc96`；加载计数与队列读取失败状态 `af8c8ca`；更新截图测试定位 `5cad16c`；读取失败时禁用已选任务判定 `6bb4f45`。
- T03 重测：首次截图尝试因过时的 `.fw-review-heading__summary` 定位失败，visual-check 运行到位但截图组未完成；随后更新断言并收敛 Segmented 悬停时序，再次重跑通过。第三轮重截通过，为聊天两档、典型日四档、自动前进等完整证据。四档视觉检查没有 off-palette，767 唯一 `cutText` 是 `Toggle Sidebar` 的 sr-only 可访问名称，视觉上只显示图标，不截断可见文字。
- 槽位修正说明：本轮核对 `scripts/e2e-gates.mjs`，bdb1657 已让 Web baseline 按调用方 `FW_SLOT` 选择数据库及报告目录，非并行默认仍为槽 3。已把调用规则补入 `docs/context/dev-environment.md`。
- T06 全量门首轮运行 `21:29:05` 至约 `21:46:37 +08:00`（依据 Mobile 583.5 秒和 Web 468.3 秒日志）：Web 基线与 Mobile E2E 共用槽 2 导致门禁数据互相影响。追加 Mobile 固定槽 1 后经独立 Subagent 审查确认无问题，待重跑全量门。
- 2026-12-02 本轮起止：开工 `18:41:03 +08:00`；收口 `20:10:19 +08:00`。
- 2026-12-02 本轮用户决定（原话「A 右栏切 Tab」）：已批准 AC-01 变更，详见 `spec.md` AC-01、`.visual/web/decisions.md`「八、用户决定替换 D-16 与 L-11」；原话记入本计划「回修」。
- 2026-12-02 本轮起止：开工 `12:44:31 +08:00`；收口 `13:37:28 +08:00`。
- 2026-12-02 本轮起止：开工 `12:23:20 +08:00`；按用户停止条件收口 `12:33:53 +08:00`。workflow 夹具缺失修复提交 `62af29a`，其单测 `python -m unittest scripts.tests.test_validate_docs.TemplateConsistencyTests.test_unit_created_from_template_passes -v` 通过；完整 workflow 门尚未运行。
- 2026-12-02 回归调查：`.git/workflow/web-baseline.log` 的 `chat.spec.ts:112` 和 `ui-foundation.spec.ts:88` 与 `092979a` 将队列改为默认只渲染“待人工”有关；原测试直接查“今天已判定”分段的按钮，修复方向是在测试中按目标任务切换分段并保留业务断言。`orgs.spec.ts:130` 在 `076e421`、`FW_SLOT=2` 的对照运行仍于 `getByRole('button', { name: '退出登录' })` 120 秒超时，页面快照只显示折叠账户菜单；命令为 `FW_SLOT=2 pnpm exec playwright test --config=playwright.web.config.ts tests/web/orgs.spec.ts tests/web/users.spec.ts --grep 'FW-025 AC-06|FW-024 AC-08 管理员创建店长并完成首次改密'`，证据为 `.run/fw055-baseline/tests/web-results/slot-2/orgs-FW-025-AC-06-Web-注册与管理员密码找回/error-context.md`。该红项在 FW-055 之前已存在，依用户指令在首次确认后停止；`users.spec.ts:10` 尚未执行完，不能记为基线结果。临时对照工作树保留以便查看证据。

- 2026-12-01 用户裁决（来自 FW-054 交接的分数环色板偏差）：本单元在 **Web 控制台根节点局部覆盖 `--fw-primary` 指向新主色**，让分数环等仍消费 `--fw-*` 的共享组件拿到新色板。`tests/web/task-review.spec.ts` 的「弧色等于该元素上的 `--fw-primary`」是相对断言，局部覆盖后照样成立——**不改 `packages/tokens` 的共享定义，也不改该断言**。FW-054 已把分数环颜色改回消费 `--fw-*`，就是为了给这条路留口子。

- 2026-12-01 批准：P5 task-review 尾部断言适配（整单判完先验前进到下一任务，再从「今天已判定」重开该任务续验宽限期/改判；h1 aria-label 保留门店名，heading 定位断言不改）；P6 反馈横幅四案文案（见 spec AC-04）；P7 缺照片原因「未上传，上传后可判定」；P11 中间判定横幅带「整单待判定 · 截止 HH:MM 自动判定」。

- 2026-12-01 讨论：task-review.spec.ts 尾部断言适配自动前进（P5）：整单判完先验证前进到下一任务，再从「今天已判定」重新打开该任务继续宽限期/改判断言；detailSheetWidth 与 2560 断言靠 `.fw-console-sheet` 保持工作区外层包裹来满足，不改断言。
- 2026-12-01 讨论：详情页头 h1 可见文字改任务名（D-19），aria-label 保留门店名（M-02/M-12 分离手法）→ task-review 的 heading { name: site.name } 定位不改；P5 只涉及自动前进后的尾部断言顺序。
- 2026-12-01 讨论：反馈横幅只在真实发通知的事件说「已通知店长」：打回恒发 item_rework；通过/不合格仅在整单首次判定或改判时发；整单未决时的中间判定横幅写「整单待判定 · 截止 HH:MM 自动判定」（建议采纳 S2，默认不做则只显「已判定「X」」不带通知句）。
- 2026-12-01 讨论：部分判定任务离开队列是 D-20 的已知后果（P1-13 未采纳第三段），不加承载；如今日视图/看板可查。
- 2026-12-01 讨论：768 混合档不截图（端约束卡第 1 条），取 769/767 两侧。
- 2026-12-02 执行偏差：T01/T02 调试截图与交互样例通过 Playwright 路由样例提供任务与照片签名 URL；Web 槽 2 种子数据无待人工任务，且 demo-day 脚本需要 Web 配置未启用的 demo clock。截图仅用于本轮并排与状态排版自查，不冒充 AC-08 典型日截图；真实演示日造数和 AC-08 留给 T03。
- 2026-12-02 测试适配：`tests/web/console.spec.ts` 打开折叠账户菜单后退出，并按审核队列分段切换到任务所在段；`tests/web/task-review.spec.ts` 按批准的 P5 顺序先验证整单退出待人工队列，再从今天已判定重开继续原宽限期、改判和分数环断言。未删断言或改变断言含义。

- 2026-12-02 本轮回归处理：`chat.spec.ts:112` 按 `target.decidedAt` 切到“今天已判定”分段后点击目标任务，断言内容不变；`ui-foundation.spec.ts:88` 仅当待人工分段没有“查看任务”按钮时切到“今天已判定”，随后原断言不变，最终仍在隐藏的“退出登录”按钮超时，匹配 P9 登记现象。两条 `console.spec.ts` 预期失败在门禁日志中都已通过，删除对应预期失败条目。额外的 4 项均是 `tests/web/fw055.spec.ts` 新增用例，日志显示 4 项全通过。基线计数改为 45 项、41 通过、3 失败、1 跳过。提交：测试调整 `bfb23eb`；门禁身份和计数 `cef5714`。基线仍保留 `orgs.spec.ts:130`、`users.spec.ts:10` 两条退出登录预期失败。
- 2026-12-02 T03 造数首跑失败：`runDemoDay` 指定项未转人工；根因为 demo API 未加载已存在的 `--fake-ai-failure` 预加载。demo 截图专用开关同时加载 `--demo-clock --fake-ai-failure` 后，造数稳定完成。另一次截图流程修正为重新进入审核队列后截初始加载态；任务定位增加任务名条件，并选可判定的打回按钮，避免选中同店同日另一任务的禁用按钮。最终 T03 Playwright 1/1 通过，截图后的槽 2 数据与存储已由 demo 配置全局 setup 重置。
- 2026-12-02 T03 visual-check「三 实现页」原样输出：
  - 1440：`{"url":"/console","viewport":"1440×900","texts":54,"hScroll":null,"cutText":[],"overlap":[],"thinHeading":[],"fontNotLoaded":[],"smallTouch":[],"offPalette":["底色「FloorWalk 今日视图」#F2F5FB","文字「FloorWalk」#202944","底色「SPAN」#EDF0F6","文字「许嘉诚」#202944","文字「商家管理员」#616F88","底色「Toggle Sidebar」#F2F5FB","底色「5」#C63F51"],"offPaletteCount":7}`
  - 1024：`{"url":"/console","viewport":"1024×900","texts":42,"hScroll":null,"cutText":[],"overlap":[],"thinHeading":[],"fontNotLoaded":[],"smallTouch":[],"offPalette":["底色「FloorWalk 今日视图」#F2F5FB","文字「FloorWalk」#202944","底色「SPAN」#EDF0F6","文字「许嘉诚」#202944","文字「商家管理员」#616F88","底色「Toggle Sidebar」#F2F5FB","底色「5」#C63F51"],"offPaletteCount":7}`
  - 769：`{"url":"/console","viewport":"769×900","texts":33,"hScroll":null,"cutText":[],"overlap":[],"thinHeading":[],"fontNotLoaded":[],"smallTouch":[],"offPalette":["底色「Toggle Sidebar」#F2F5FB","底色「Toggle Sidebar」#F2F5FB","底色「5」#C63F51"],"offPaletteCount":3}`
  - 767：`{"url":"/console","viewport":"767×900","texts":32,"hScroll":null,"cutText":["「Toggle Sidebar」文字宽 94 框宽 1"],"overlap":[],"thinHeading":[],"fontNotLoaded":[],"smallTouch":[],"offPalette":["底色「Toggle Sidebar」#F2F5FB","底色「Toggle Sidebar」#F2F5FB","文字「Toggle Sidebar」#202944","底色「5」#C63F51"],"offPaletteCount":4,"cutTextCount":1}`
- 2026-12-02 T03 视觉项处理：四档均无页面横滚、重叠、标题字重/字体或触控目标问题。调色板命中来自 `.fw-web-next` 之外的控制台外壳主题变量与未读数徽标，保留当前布局；767 的 1 条截断为侧栏切换按钮被 `sr-only` 隐藏的英文可访问标签，截图中按钮仅显示图标，没有可见文字截断，因此不改产品样式。图像对照：典型日 1440、打回展开与判完自动前进 1440 已目视核对。
- 2026-12-02 1024 队列回修：原 28/72 上下分区导致队列卡在「查看任务」处被详情覆盖。将 1024～1200px 调为约 64/36，首两张卡完整可见；一次重截的典型日和巡检沟通 Tab 已目视复核，visual-check 1024 全项通过。
- 2026-12-02 AC-03 焦点复验：`FW-055 自动前进后将焦点交给新的当前检查项` 在槽 2 全量测试中通过。此前失败记录由这次通过结果替代。
- 2026-12-02 全量测试与门禁：修正 420px 元信息断言后，`tests/web` 为 43 passed、3 个已登记失败、1 跳过；`python scripts/gate.py web-baseline` 通过。由于上游门禁原先固定槽 3 且仍按 45 项计数，按本轮用户要求调整为尊重显式槽位，基线计数更新至 47/43，提交 `bdb1657`。
- 2026-12-02 T04：主 Agent 逐张核对 13 张截图、A 方案线框与决定日志；独立盲评子 Agent 的挡使用/难看均为 0。Claude 审图把聊天附件的英文原生选择器列为难看项。按用户要求不超过三轮、不继续改 CSS 重截；该可见文案与控件变更超出已批准 AC，工作单元停在 blocked。T05、T06 未执行。
