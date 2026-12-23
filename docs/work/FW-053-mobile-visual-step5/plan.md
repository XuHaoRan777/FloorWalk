# Mobile 视觉步骤五：映射与组件加首片 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：T05 完成；全量门、代码审查与方式 A 人工验收均通过
- 本会话开工：2026-12-02 08:53 Asia/Shanghai；用户裁定选择器保留 Expo 系统 Picker，按 Figma 改收起态，展开态记为「系统界面，不做并排比对」。
- 本会话收口：2026-12-02 10:25 Asia/Shanghai；三项已分别提交。组件全视口视觉检查通过；Mobile 全量 E2E 两轮都存在管理员模板测试失败，另有管理员视觉证据在全量时歇性失败，T03b 保持 `in_progress`，不推进 T04／T05。
- 本次开工：2026-12-02 10:51 Asia/Shanghai；修复模板重排输入值回归、查管理员视觉证据用例全量失败、T03b 收口、T04 自查与 T05。
- 本次收口：2026-12-02 12:16 Asia/Shanghai；T03b、T04 完成，独立最终审查复核无 finding；Mobile 类型、lint、E2E 通过。全量门 workflow 与 Web baseline 未通过，停在交接前，不归档。
- 归档验收：2026-12-02 14:18 Asia/Shanghai；FW-055 修复后六道全量门通过。用户回复「没问题」，确认组件对照页与首片七态人工验收通过，并授权推送。

Preflight：动 `apps/mobile`（变量/组件/首片/开发路由）、`tests/mobile`、`scripts/dev/figma-tokens.mjs`。Figma 只读（fileKey `bGpPXwKvSOe9jiOLxAlATm`）。开工先证明已加载 oil-ui-pro 与 Figma 官方 skill。截图用 FW-052 脚本。后端/Metro 经 `proc.mjs` 起停。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 映射与变量生成：`use_figma` 导出变量快照入库；`figma-tokens.mjs` 只生成 `--fw-mobile-*`；变量对照表；组件映射表 | `done` | AC-01、AC-02：生成文件 + 映射表 |
| T02a | 对照页骨架（`__DEV__` 路由）＋状态标签、底栏、品牌行、任务行、进度条照 Figma 改好；**每个组件带与 Figma 总览帧同视口的并排截图**，每改一个就在同一提交里加进对照页并跑一次 visual-check「三 实现页」 | `done` | AC-03、AC-04、AC-07（组件）：逐组件并排截图 |
| T02b | 入口行、空状态、加载状态、读取失败照 Figma 改好并补进对照页；**每个组件带并排截图**，同样每改一个跑一次 visual-check | `done` | AC-03、AC-04（其余四类）：逐组件并排截图 |
| T03 | 首片店长今日待巡 390/360 照 7 帧还原，任务名/沟通入口/品牌行/店长底栏 | `done` | AC-05、AC-06、AC-07（页面）：首片两档截图 |
| T03b | 八个基础控件照 Figma 改好并补进对照页；确认清单剩余 14 项排除在本单元之外 | `done` | AC-03、AC-04：八个控件对照与双视口截图；剩余清单列于下表 |
| T04 | 交接前自查三项（对帧/操作/盲评）+ 独立审图 | `done` | AC-08：14 张逐帧图、操作用例、盲评清零 |
| T05 | 最终代码审查 | `done` | 独立审查、六道全量门与方式 A 人工验收均通过 |

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 | passed | `use_figma` `getLocalVariableCollectionsAsync()`+`getLocalVariablesAsync()` | `scripts/dev/figma-variables.json` | AC-01：5 集合 78 变量（Color Primitives 25／Color 25／Brand 2／Metrics 24／Typography 2），默认模式 Value，别名解析到最终值，含 codeSyntax 与 scopes；不用令牌、不用选中 |
| T01 | passed | `node scripts/dev/figma-tokens.mjs` | `apps/mobile/mobile-tokens.css` | AC-01：生成 33 个 `--fw-mobile-*`，文件头「生成，勿手改」；`global.css` 删掉 33 行重复定义改为 `@import`；`packages/tokens/tokens.css` 未动；重跑幂等。`pnpm --filter @apps/mobile typecheck`／`lint` 通过 |
| T01 | passed | `use_figma` Components 页 `24:4` `findAllWithCriteria` | `docs/work/FW-053-mobile-visual-step5/plan.md` | AC-02：映射用本 plan 的变量对照表＋组件映射表（Professional 写不进 Code Connect）；32 组件集＋22 散组件实读；代码有/Figma 无与反向差异已单列 |
| T02a | passed | `FW_SLOT=1 FW_COMPONENT_GALLERY=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/component-gallery.spec.ts` | `.visual/step5/compare-status-tag-390.png` | 对照页骨架 `app/dev-components.tsx`（`__DEV__` 守卫，不入生产导航）＋状态标签十态；390/360 各一张并排图；`1 passed (45.4s)` |
| T02a | passed | 同上 | `.visual/step5/visual-check.json` | visual-check「三 实现页」390 与 360 各一次：hScroll null、cutText/overlap/thinHeading/fontNotLoaded/smallTouch 全空；**offPalette 1 条：根容器底色 #F2F2F2 不在调色板**（Expo 根视图默认底色，非组件色），待 T02a 收口前处理 |
| T01 回修 | passed | `node scripts/dev/figma-tokens.mjs` | `packages/tokens/tokens.css` | AC-01 单一来源：脚本只替换两行标记之间的 33 行 `--fw-mobile-*` 颜色，其余（含共享 `--fw-primary` 与 mobile 的 space/radius/text/shadow）逐字不动；写完自动跑 `generate-native.mjs`。`apps/mobile/mobile-tokens.css` 已删、`global.css` 的 `@import` 已去掉（`global.css:5` 本来就引 tokens.css） |
| T01 回修 | passed | 快照改色 → 重跑 → 三处核对 → 改回 | `packages/tokens/native.json` | AC-01「重跑即同步」实测：把快照 `color/success-tint` 改成 #123456 重跑，tokens.css:58-59、native.json `mobile.successTint`/`successBackground`、Expo Web `getComputedStyle(:root)` **三处同时**变 #123456；还原后三处同时回 #f6ffed，`generate-native.mjs --check` 通过 |
| T02a | passed | `FW_SLOT=1 FW_COMPONENT_GALLERY=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/component-gallery.spec.ts` | `.visual/step5/visual-check.json` | 根容器底色收口：390/360 各一次，hScroll null，cutText/overlap/thinHeading/fontNotLoaded/smallTouch/**offPalette 全空**；并排图 `.visual/step5/compare-status-tag-390.png`、`compare-status-tag-360.png` 同批重出。`python scripts/gate.py mobile-types mobile-lint` 2/2 passed |
| T02a | passed | `FW_SLOT=1 FW_BOTTOM_BAR_EVIDENCE=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/bottom-bar-evidence.spec.ts` | `.visual/step5/compare-bar-manager-today-390.png` 等 16 张 | 底栏从真实路由取证（fixture 登录，不造 stub props）：店长 `/today` `/records` `/notifications` `/profile` ＋ 管理员 `/admin/today` `/admin/review` `/admin` `/admin/profile`，各选中一次 ×390/360；与 Figma 211:4 的 8 个变体一一对应并排。`1 passed (54.3s)` |
| T02a | passed | 同上 | `.visual/step5/visual-check-bottom-bar.json` | 16 个真实页面各跑一次 visual-check：**hScroll／fontNotLoaded／smallTouch／offPalette 全 0**；底栏实测 Tab 98×60、胶囊 44×28 圆角 10 #E6F4FF、图标 20、文字 11px/700 #0958D9，与稿一致。**页面级仍有 38 条**（cutText 4／overlap 20／thinHeading 14），全部在 records／notifications／profile／admin 各页的页头与正文，不属底栏，逐条见「决策与偏差」，留 T03／步骤六 |
| T02a | passed | `FW_SLOT=1 FW_COMPONENT_GALLERY=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/component-gallery.spec.ts` | `.visual/step5/compare-brand-row-manager-390.png`、`compare-brand-row-admin-390.png`（360 同名） | 品牌行两个角色变体进对照页：店长照帧实例 `509:794`，管理员照 `205:2`。实测 350×36、间隙 8、Logo 34、两侧 12px/18 #595959、日期右对齐；`1 passed (35.5s)` |
| T02a | passed | 同上 | `.visual/step5/visual-check.json` | 加品牌行后 390/360 各一次：texts 18，hScroll null，cutText/overlap/thinHeading/fontNotLoaded/smallTouch/offPalette **全空** |
| T02a | passed | `FW_SLOT=1 FW_COMPONENT_GALLERY=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/component-gallery.spec.ts` | `.visual/step5/compare-task-row-390.png`、`compare-compact-task-row-390.png`（360 同名） | 任务行照 `173:5` 三行样张、紧凑行照 `559:20` 进对照页。实测行 60 高、上下 8、列 54/自适应/49、间隙 8、时间 11/16.5、标题 12 Bold/18、副行 11/16.5、分隔线在第 2 行起顶边；紧凑行 54 高、时间列 76、任务名 14 Bold、状态底 70×24。`1 passed (35.5s)` |
| T02a | passed | 同上 | `.visual/step5/visual-check.json` | 加两节后 390/360 各一次：texts 36，hScroll null，cutText/overlap/thinHeading/fontNotLoaded/smallTouch/offPalette **全空** |
| T02a | passed | `FW_SLOT=1 FW_COMPONENT_GALLERY=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/component-gallery.spec.ts` | `.visual/step5/compare-progress-bar-390.png`、`compare-progress-bar-360.png` | 进度条照 `173:4` 七段样张进对照页：350×8、外层圆角 999＋裁剪＋底色 #F5F5F5、七段等宽紧挨无间隙、段本身无圆角，配色顺序与稿一致。`1 passed (37.6s)` |
| T02a | passed | 同上 | `.visual/step5/visual-check.json` | 五节齐后 390/360 各一次：texts 37，hScroll null，cutText/overlap/thinHeading/fontNotLoaded/smallTouch/offPalette **全空** |
| T02a | passed | `FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/mobile-inspection.spec.ts tests/mobile/admin-today.spec.ts tests/mobile/records.spec.ts tests/mobile/notifications.spec.ts tests/mobile/profile.spec.ts` | `tests/web-results/mobile-slot-1/` | 五项做完跑一次今日页与底栏相关界面用例：**31 passed (1.9m)**，含今日任务四态与跨零点时间、Tabs 切换更新 URL、未登录无底栏、通知角标 99+、360 宽个人页不挤压。无改断言、无删用例 |
| T03 | passed | `FW_SLOT=1 FW_TODAY_FIRST_SLICE=1 FW_SCREENSHOT_MODE=demo pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/today-first-slice.spec.ts` | `.visual/step5/compare-today-typical-{390,360}.png` | 品牌行三文字节点修改后重出典型帧；两档外观对照修改前一致，门店名省略空间保留，店长名与日期未被挤压；visual-check 两档 `cutText=[]`、`hScroll=null`、`thinHeading=[]`、`smallTouch=[]`、`offPalette=[]`；`1 passed (3.4m)` |
| T03 | passed | `FW_SLOT=1 python scripts/gate.py mobile-types mobile-lint`；`FW_SLOT=1 python scripts/gate.py mobile-e2e` | `.git/workflow/mobile-e2e.log` | 类型检查、lint、Mobile 全量 E2E 均通过；55 项，50 passed、5 skipped、0 failed。首轮全量中 `admin-dashboard.spec.ts` 慢请求用例失败，独立复跑通过后重跑全量通过；门记录耗时 226.5s |
| T03b 选择器 | passed | `FW_SLOT=1 FW_COMPONENT_GALLERY=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/component-gallery.spec.ts` | `.visual/step5/compare-selector-390.png`；`.visual/step5/real-page-template-controls-390.png`；`.visual/step5/visual-check.json` | `1 passed (38.2s)`；390 宽 `hScroll=null`，`cutText`、`overlap`、`thinHeading`、`fontNotLoaded`、`smallTouch`、`offPalette` 均为空；真实页为 Admin 模板新建页。每组件检查默认只跑 390，最终批次用同一用例补 360 |
| T03b 开关 | passed | `FW_SLOT=1 FW_COMPONENT_GALLERY=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/component-gallery.spec.ts` | `.visual/step5/compare-switch-390.png`；`.visual/step5/real-page-template-controls-390.png`；`.visual/step5/visual-check.json` | `1 passed (39.0s)`；390 宽 `hScroll=null`，`cutText`、`overlap`、`thinHeading`、`fontNotLoaded`、`smallTouch`、`offPalette` 均为空；真实模板页保留「启用 AI 审核」可见标签 |

| T03b 复选框 | passed | `FW_SLOT=1 FW_COMPONENT_GALLERY=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/component-gallery.spec.ts` | `.visual/step5/compare-checkbox-390.png`；`.visual/step5/visual-check.json` | `1 passed (41.9s)`；390 宽 `hScroll=null`，`cutText`、`overlap`、`thinHeading`、`fontNotLoaded`、`smallTouch`、`offPalette` 均为空；复选框无真实页面调用，按用户选择只在对照页取证 |
| T03b 批次视觉检查 | passed | `FW_SLOT=1 FW_COMPONENT_GALLERY=1 FW_COMPONENT_GALLERY_ALL_WIDTHS=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/component-gallery.spec.ts` | `.visual/step5/visual-check.json`；`.visual/step5/compare-selector-{390,360}.png`；`compare-switch-{390,360}.png`；`compare-checkbox-{390,360}.png`；`real-page-template-controls-390.png` | `1 passed (50.6s)`；390×844、360×844 两档 `texts=25`、`hScroll=null`，`cutText=[]`、`overlap=[]`、`thinHeading=[]`、`fontNotLoaded=[]`、`smallTouch=[]`、`offPalette=[]`；已对 Figma 节点并排并另取选择器已选态 `251:11`。选择器展开态按用户裁定为系统界面、不做并排比对 |
| T03b 回归修复 | passed | `FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/admin-templates.spec.ts` | `tests/web-results/mobile-slot-1/` | `d8665ef` 的 AdminField 输入替换单独回退后，旧 Expo 输入框无法完成 AI 标准输入，测试超时；恢复 Figma 输入外观后复现第 62 行预期「文字记录」、实得空值。移除仅初始化一次的 `useNativeState`，改用 `MobileTextInput` 的 `value` 受控；原断言未改，`1 passed (42.2s)` |
| T03b 管理员视觉证据回归 | passed | 单独运行 `FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/admin-visual-evidence.spec.ts`；随后与 `admin-templates.spec.ts` 同进程运行 | `docs/work/FW-048-mobile-admin-main-path/evidence/`；`tests/web-results/mobile-slot-1/` | 单独 `1 passed (54.3s)`；修复模板用例后顺序运行 `2 passed (1.1m)`。该用例自行创建 Dashboard 与 Review fixture 并在 finally 清理；与前一模板用例串行时未复现依赖遗留状态 |
| T04 首片逐帧核对 | passed | `FW_SLOT=1 FW_TODAY_FIRST_SLICE=1 FW_SCREENSHOT_MODE=demo pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/today-first-slice.spec.ts` | `.visual/step5/compare-today-{typical,all-done,empty,overdue,rework,loading,error}-{390,360}.png`；`.visual/step5/visual-check-today.json` | 重出七帧 × 390/360 共 14 张并排图；空态卡片上移、首片任务行隐藏分隔线、品牌行分隔点收窄。`1 passed (3.9m)`；两档 `hScroll=null`、`cutText=[]`、`thinHeading=[]`、`fontNotLoaded=[]`、`smallTouch=[]`、`offPalette=[]`，仅保留通知角标重复文本层诊断 |
| T04 首片操作 | passed | `FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/mobile-inspection.spec.ts -g '任务详情显示检查项结论|FW-008 AC-03 Tabs'` | `tests/web-results/mobile-slot-1/` | 店长今日页点击任务行进入详情、详情重试和 Tab 往返正常；`2 passed (47.3s)` |
| T04 截图盲评 | passed | 独立子 Agent 仅查看 14 张 Figma/实现截图 | `.visual/step5/compare-today-{typical,all-done,empty,overdue,rework,loading,error}-{390,360}.png` | 第三轮复看：挡使用 0、难看 0；七种状态两档逐张均通过。消息数差异按 AC-05 以脚本输出为准 |
| T05 最终审查 | passed | 独立 Subagent 按 `docs/howto/final-review.md` 审阅完整差异、AC-01～AC-08 与八个失败域；finding 复核后关闭 | `docs/context/mobile-design.md`；本单元完整差异 | 审查结论无 finding；审查中的交接偏差项经核对后补入范围变化，打回提示旧待定记录已按后续用户裁定标为历史，审查复核通过 |
| T05 全量机器门 | passed | `FW_SLOT=1 python scripts/gate.py` | `.git/workflow/workflow.log`；`.git/workflow/mobile-e2e.log`；`.git/workflow/web-baseline.log` | 6 门全通过：docs 0.3s、workflow 65.3s、mobile-types 2.3s、mobile-lint 1.7s、mobile-e2e 50 passed／5 skipped（273.7s）、web-baseline 471.5s；HEAD `c970eb8`，代码指纹 `259e3fb5683b451b` |
| 人工验收 | passed | 用户在查看组件对照页与首片七态后回复「没问题」 | `.visual/step5/` | 用户确认整单方式 A 验收通过；该回复同时授权归档推送 |

批次 visual-check 原始检查字段如下，390×844 与 360×844 结果相同：

```json
[
  {
    "width": 390,
    "result": {
      "url": "/dev-components",
      "viewport": "390×844",
      "texts": 25,
      "hScroll": null,
      "cutText": [],
      "overlap": [],
      "thinHeading": [],
      "fontNotLoaded": [],
      "smallTouch": [],
      "offPalette": []
    },
    "offPaletteElements": []
  },
  {
    "width": 360,
    "result": {
      "url": "/dev-components",
      "viewport": "360×844",
      "texts": 25,
      "hScroll": null,
      "cutText": [],
      "overlap": [],
      "thinHeading": [],
      "fontNotLoaded": [],
      "smallTouch": [],
      "offPalette": []
    },
    "offPaletteElements": []
  }
]
```
| T03b 全量 E2E（前次停点） | blocked | 第 1 次：`FW_SLOT=1 pnpm e2e:mobile`；第 2 次：同命令 | `.git/workflow/mobile-e2e.log`；`tests/web-results/mobile-slot-1/` | 第 1 次 `47 passed / 5 skipped / 3 failed`，日程开关、模板条目重排、管理员视觉证据失败；日程开关路径在修复后通过。第 2 次 `48 passed / 5 skipped / 2 failed`，模板条目重排与管理员视觉证据仍失败。此为上次会话的历史停点；本次发现并修复 `AdminField` 的 value 同步问题，模板单测通过；管理员视觉证据单独与紧接模板用例运行均通过。全量状态以本次 T05 机器门结果为准 |

## T02a 收口（2026-12-01）

会话 14:58–15:40，约 42 分钟。五个组件各一次提交，每次提交都带同批重出的并排图与 visual-check 输出。

| 组件 | Figma 节点 | 代码文件 | 和稿的差别 | 改了什么 | 并排截图 | 提交 |
| --- | --- | --- | --- | --- | --- | --- |
| 对照页根容器 | 无组件节点（导航主题底色） | `apps/mobile/app/_layout.tsx`、`app/dev-components.tsx` | 无 | `ThemeProvider` 把 `DefaultTheme.colors.background` 绑到 `--fw-mobile-background`；对照页 ScrollView 写死白色改成变量 | `.visual/step5/compare-status-tag-390.png`、`-360.png` | `ceda8fb` |
| 底栏（店长 4＋管理员 4） | `211:4` 八变体：`211:2`/`379:3155`/`379:3178`/`379:3201`/`211:3`/`379:3224`/`379:3250`/`379:3276` | `components/mobile/use-tab-colors.web.ts`、`app/(authenticated)/(tabs)/_layout.tsx`、`mobile-bottom-bar.tsx`、`mobile-tab-button.tsx` | 店长四态**零差**（Tab 98×60、胶囊 44×28 圆角 10 #E6F4FF、图标 20、文字 11/13.75 700 #0958D9、白底顶 1px #F0F0F0、390×61）。残留：lucide 图标外框圆角、比稿自绘版外扩约 1px。管理员四态**有差且不改**（五 Tab 多「通知」、#1677FF、10px/400、无胶囊、Tab 78 宽），非目标留步骤六 | Web 覆盖 hook 补 `mobilePrimary`/`mobilePrimaryText`/`mobilePrimarySoft`（原来选中色回落 #007AFF、胶囊不画）；今日待巡图标 `ClipboardCheck`→`CalendarCheck`、记录 `ListChecks`→`FileText` | `.visual/step5/compare-bar-{manager-today,manager-records,manager-notifications,manager-profile,admin-today,admin-review,admin-management,admin-profile}-{390,360}.png`（16 张） | `ce1865a` |
| 状态标签「已改判」图标 | `170:7` 的 `167:3` | `components/mobile/mobile-status-tag.tsx` | 无（导出稿 SVG 与 lucide `refresh-cw` 路径逐点一致） | `ArrowLeftRight`→`RefreshCw` | 同状态标签节 | `ce1865a` |
| 品牌行 | 帧实例 `509:794`（主节点 `173:2`）／管理员 `205:2` | `components/mobile/mobile-brand-row.tsx`（新）、`today-format.ts` | **Logo 颜色**：稿 #365DE8 描边＋#058D84 点，代码 #1677FF＋#722ED1（Brand 变量未生成，留后续单元）。其余零差 | 新建组件两个角色变体；Logo 34；文字 12/18 #595959；日期按门店时区「M月D日 周X」右对齐；新增 `formatBrandDate` | `.visual/step5/compare-brand-row-manager-{390,360}.png`、`compare-brand-row-admin-{390,360}.png` | `eaca600` |
| 任务行 | `173:5`（行 `96:3`/`96:16`/`96:26`） | `components/mobile/mobile-task-row.tsx`、`mobile-status-tag.tsx`、`today-screen.tsx` | 无可见差 | 行高 68→60、时间列 48→54、时间 12→11/16.5、标题 14 Regular→12 Bold/18、副行 12→11/16.5、正文间隙 4→2；分隔线改第 2 行起顶边（新增 `first`，今日页传 `index === 0`）；标签用新 `plain` 变体（纯文字 28 高） | `.visual/step5/compare-task-row-{390,360}.png` | `8282ec1` |
| 紧凑任务行 | `559:20`（状态底 `559:24`） | `components/mobile/mobile-compact-task-row.tsx`（新）、`mobile-status-tag.tsx` | 无可见差 | 新建组件：54 高、时间列 76（11/14）、任务名 14 Bold/18、说明 11/14、状态底 70×24；标签加 `compact` 变体。**不接管理员今日页**，留步骤六 | `.visual/step5/compare-compact-task-row-{390,360}.png` | `8282ec1` |
| 进度条 | `173:4` | `components/mobile/mobile-progress-bar.tsx`（新）、`today-progress.tsx`、`today-screen.styles.ts` | 无 | 抽出轨道组件：350×8、外层 pill 圆角＋裁剪＋#F5F5F5 底、七段等宽紧挨（间隙 4→0）、段圆角去掉、`minWidth` 6→0 | `.visual/step5/compare-progress-bar-{390,360}.png` | `2373cb2` |

### visual-check 输出（原样）

对照页「三 实现页」，`headingFont: /WenKai|文楷/i`、`minTouch: 44`、palette 由 `scripts/dev/figma-variables.json` 生成：

```json
[{"width":390,"url":"/dev-components","viewport":"390×844","texts":37,"hScroll":null,"cutText":[],"overlap":[],"thinHeading":[],"fontNotLoaded":[],"smallTouch":[],"offPalette":[]},
 {"width":360,"url":"/dev-components","viewport":"360×844","texts":37,"hScroll":null,"cutText":[],"overlap":[],"thinHeading":[],"fontNotLoaded":[],"smallTouch":[],"offPalette":[]}]
```

底栏 16 个真实页面（8 态 ×390/360）各跑一次，`.visual/step5/visual-check-bottom-bar.json`：`hScroll 0／cutText 4／overlap 20／thinHeading 14／fontNotLoaded 0／smallTouch 0／offPalette 0`。底栏相关三类（hScroll／smallTouch／offPalette）全 0；其余 38 条是页面级问题，逐条登记在「决策与偏差」，留 T03／步骤六。

### 按裁决表自己定的事

1. 导航主题底色全局绑变量（而不是只改对照页）——`contentStyle` 够不到 Background，只能从主题改。
2. 底栏两个 Tab 图标换成同族 lucide，不为四个图标引入 bespoke SVG 资产。
3. 状态标签加 `plain`/`compact` 变体，照各行内稿而不是统一用组件库那一版。
4. 品牌行宽度自适应、长门店名省略，`trailing` 留给步骤六的铃铛。
5. 进度条抽成独立组件，页面版标题与汇总排布不动。
6. 并排图改上下堆叠。


## T02a 回修（2026-12-01 会话 2，15:50 起）

| 项 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| 回修1 Logo Brand 变量 | passed | `node scripts/dev/figma-tokens.mjs` + `python scripts/gate.py mobile-types mobile-lint` + gallery | `.visual/step5/compare-brand-row-manager-390.png` | Brand 集合 logo-mark-stroke/#365de8、logo-dot/#058d84 进生成段（35 个 --fw-mobile-*）；BrandMark 引用生成变量；并排图实现侧 Logo 蓝描边+青绿点与稿一致。提交 b913d4c |
| 回修1 附带修陈旧副本 | passed | 同上 | `apps/mobile/mobile-tokens.json` | App 实际 import 的是 FW-049 手工副本（tint #FFFFFF/input #BFBFBF 陈旧）；generate-native 现同步其 mobile/mobileFont 两段（不碰共享 colors/圆角/间距），重启 Metro 不再打回旧 tint。共享 colors.primary 仍 #1677FF 未动 |
| 回修2 白底参照 | passed | `FW_SLOT=1 FW_COMPONENT_GALLERY=1 … component-gallery.spec.ts` | `.visual/step5/compare-task-row-390.png`、`compare-status-tag-390.png`、`compare-progress-bar-390.png` | 参照改首片帧白底实例：509-summary-tags（裁 20,166,330,28）、509-task-rows（裁 20,676,350,240）、509-progress（裁 20,208,350,8）；任务行样张照帧第 3-6 行；1 passed (48.3s)。提交 fad18a8 |
| 回修2 胶囊底色逐态 | passed | 同上（visual-check 内断言） | `.visual/step5/visual-check.json` | 8 条 pillColors 全等于稿：已完成#f6ffed／进行中#e6f4ff／逾期#fff1f0／未开始#f5f5f5（默认汇总标签＋plain 任务行各 4）；390/360 hScroll/cutText/overlap/thinHeading/fontNotLoaded/smallTouch/offPalette 全空 |
| 回修3 web 展开 | passed | `FW_SLOT=1 FW_BOTTOM_BAR_EVIDENCE=1 … bottom-bar-evidence.spec.ts` | `.visual/step5/compare-bar-*-390.png` | use-tab-colors.web.ts 改展开 .ts 只覆盖差异键；注意 Web 平台 split 自导入递归，须显式 `./use-tab-colors.ts`；mobileTabTextSize 保持 undefined（管理员底栏字号留步骤六） |

- 2026-12-01 回修1 决定：生成段新增 2 个名字（--fw-mobile-logo-mark-stroke/-dot）属 additive，不改既有 33 名；generate-native 同步 App 副本仅 mobile/mobileFont 两段。
- 2026-12-01 回修2 决定：状态标签拆两节——`status-tag`＝首片 4 汇总实例（白底参照），`status-tag-library`＝组件库 10 态（170:10 主节点，灰底属组件页背景，保留作全态覆盖）；任务行/进度条参照换白底裁切。样张文字照帧实例，几何/配色零差。
- 2026-12-01 紧凑任务行 559:20 保留，**步骤六接管理员页时接入**（用户本次点名）。
- 2026-12-01 字体决定：补打包 LXGW WenKai GB Medium（v1.530 上游、与 Regular 同字符表同 OFL，fontTools 4.68.0 子集，1,705,440 字节）；注册 mobileFont.display.medium；标题（MobileText role=title）改 medium/500；visual-check headingMinWeight 本项目 600→500（调用处注入，不改逐字复制的 visual-check-page.js）。


## T02b 收口（2026-12-01 会话 2）

| 组件 | Figma 节点 | 代码文件 | 和稿的差别 | 改了什么 | 并排截图 | 提交 |
| --- | --- | --- | --- | --- | --- | --- |
| 入口行 | 246:2 | `mobile-list-row.tsx`（entry 变体）、`dev-components.tsx` | 尾部图标稿为 ArrowRight（已对齐）；leading「01」稿用文楷、代码系统体（字族差，记偏差） | 新增 entry 变体：350x60 白底圆角 10、内边距 8/12、间隙 12、leading 36 底片 primarySoft、标题 12/700、副行 11、尾部 ArrowRight；默认 list 变体不动 | `.visual/step5/compare-entry-row-{390,360}.png` | 199fe53 |
| 空状态 | 173:9 | `mobile-empty-state.tsx`、`dev-components.tsx` | 标题稿 IBM Plex Sans 700、代码系统体 700（字族差）；图标稿文件形、代码 FileText 近似 | 图标底片 64→44 圆角 pill；标题 16→14/700；说明 maxWidth 300→188 居中换行 | `.visual/step5/compare-empty-state-{390,360}.png` | 13c3767 |
| 加载状态 | 253:14（253:5 局部／253:9 骨架） | `mobile-loading-state.tsx`（新）、`dev-components.tsx` | 局部圆环稿 16、代码 ActivityIndicator small≈20（尺寸差）；骨架灰块宽度照稿三行 | 新建组件两变体：局部＝圆环+14/400 说明；骨架＝三行（时间 36x10／标题 108/124/90x12／说明 88/143/106x8／标签 50x20）+行顶分隔线；不接页面 | `.visual/step5/compare-loading-inline-{390,360}.png`、`compare-loading-skeleton-{390,360}.png` | 3b9ef2f |
| 读取失败 | 254:12（254:6） | `mobile-error-state.tsx`（新）、`dev-components.tsx` | 重试触控撑到 44x44（端约束卡 #6），稿文字 18 高→组件略高于稿 100；标题 15/说明 13 不在字号 scale，用 style 字面值 | 新建组件：标题 15/500 危险色、说明 13/400、重试链接 14/500 主色 minWidth/minHeight 44；不接页面（error-banner 不动） | `.visual/step5/compare-error-state-{390,360}.png` | 1f6ad2e |

### T02b visual-check 输出（原样，对照页「三 实现页」）

```json
[{"width":390,"url":"/dev-components","viewport":"390×844","texts":44,"hScroll":null,"cutText":[],"overlap":[],"thinHeading":[],"fontNotLoaded":[],"smallTouch":[],"offPalette":[]},
 {"width":360,"url":"/dev-components","viewport":"360×844","texts":43,"hScroll":null,"cutText":[],"overlap":[],"thinHeading":[],"fontNotLoaded":[],"smallTouch":[],"offPalette":[]}]
```

pillColors 8 条（默认汇总 4＋plain 任务行 4）全等于稿：已完成#f6ffed／进行中#e6f4ff／逾期#fff1f0／未开始#f5f5f5。

### T02b 自定与偏差

- 入口行/空状态为既有组件加变体或调尺寸，页面默认形态不受影响；加载/读取失败为新建组件，**本会话不接页面**（接页面属步骤六，避免新增操作/改测试依赖）。
- 字族差：稿 Inter/IBM Plex Sans 的次级文字，代码沿用系统体（与 T02a 同口径）；标题已统一文楷 Medium/500。
- 字号 15/13 不在 mobileType scale，用 style 字面值（不新增 token，无 AC 点名）。
- 重试触控 44x44 优先于稿的 18 高文字链接（端约束卡 #6）。


## 会话 2 收尾（2026-12-01）

- 用时：15:50–16:26，约 36 分钟（T02a 三处回修 + 字体 + T02b 四组件 + 收尾测试）。
- 加载 skill：oil-ui-pro C:/Users/29019/.agents/skills/oil-ui-pro/SKILL.md v0.34.10（references/implementation、component、interaction-and-state、workspace-mobile）；Figma 官方 figma-use（远程 MCP，fileKey bGpPXwKvSOe9jiOLxAlATm）；未用 figma-console。
- 收尾测试：FW_SLOT=1 跑 mobile-inspection/admin-today/records/notifications/profile.spec.ts，31 passed (2.7m)，无改断言、无删用例。
- 机器门：每个提交跑 mobile-types + mobile-lint 均 passed；中途 error-state 一次红门已修（styles 需 ViewStyle|TextStyle、去掉未用 tokens、重试 minWidth 44）。
- 回修3 结论：底栏 8 态×390/360 重截 hScroll/offPalette/smallTouch 全 0、选中胶囊与稿一致＝不变；提交 2878ae6。
- 本会话止于 T02b；T03/T03b/T04/T05 未动。
## T02b 修正与 T03 首片（会话 3，2026-12-01）

### T02b 两处修正（各一次提交）

| 项 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| 修正1 入口行描边 | passed | `FW_SLOT=1 FW_COMPONENT_GALLERY=1 … component-gallery.spec.ts` | `.visual/step5/compare-entry-row-{390,360}.png`、`compare-empty-state-{390,360}.png` | entry 变体补 #F0F0F0 1px 描边（稿 246:2 与帧实例 509:901 一致）；对照页入口行/空状态改照白底帧实例 509:901/510:625，参照换 509-entry-row/510-empty-state。1 passed (45.3s)，visual-check 390/360 全空。提交 2389d60 |
| 修正2 --check 核 App 副本 | passed | `node packages/tokens/generate-native.mjs --check`（手改 successTint=#123456 → 退出 1 → 改回 → 退出 0） | `packages/tokens/generate-native.mjs` | --check 同时核对 apps/mobile/mobile-tokens.json 的 mobile/mobileFont 两段，手改报错「…mobile/mobileFont out of sync」。读者清单补该份。提交 470ef40 |

### T03 自定与偏差（按「谁来定」，逐条记理由）

1. **主卡焦点规则＝逾期 > 进行中 > 未开始**。依据首片三帧主卡变体：典型帧 QH-001（脚本无逾期）→进行中冷柜；逾期帧 QH-003 午间逾期→逾期卡（按钮「查看巡检任务」）；打回帧 QH-002（无逾期）→进行中冷柜。规则可逆、不新增操作，自定。
2. **任务行副行＝模板名**（裁决表 #4）。帧上「· 100 分／· 待人工复核／· 湿滑地面需复查／冷柜陈列 · 共需 2 张照片」等后缀：today 契约 tasks 只有四态，无 score/人工复核态/打回项/逐项上传态，造不出；按 AC-05 对帧口径以脚本输出为准，记偏差不停下。主卡副行只保留时窗。
3. **主卡沟通入口数据**：today 无 inspectionId 与消息数，用既有 `GET /inspector/tasks/:taskId` 取 inspectionId、`GET /inspections/:id/messages` 取条数（不改接口，AC-05 要求入口进 chat/[id] 所必需）；新增 `today-chat-entry.ts` hook，无巡检单或请求失败时隐藏入口。典型帧 coolA 3 条→「巡检沟通 · 3 条」，打回帧 coolB 0 条→「巡检沟通」。
4. **品牌行门店名取自 today.site.name**：session.user 是 User 型（无 site，登录响应即 User），加载/失败态门店名暂空，品牌行省略门店段只显示「店长 姓名」，记偏差（不动认证/数据获取，超范围）。
5. **品牌行日期/空态副行用 new Date()**（产品正确）；取证脚本钉客户端时钟到演示日 2026-11-24 15:20+08 对齐帧，产品代码不改。
6. **大数字 36/500 文楷 Medium** 不在 mobileType scale，用 style 字面值（不新增 token，T02b 同口径）。
7. **汇总标签去描边**（帧无描边，原 TodayProgress 加了 borderColor）、间隙 xl(20)；TodayProgress 去「今日进度」小标题与 n/n（页头大数字替代），标签行移到进度条上方（帧序）。
8. **主卡按钮改 hug**（帧 122 宽非满宽，testID today-resume-task 保留，48 高）；主卡/空态/全部完成卡圆角 card(20)，空态实线（原 dashed control 10）。
9. **页头副行随态**：有任务「已完成 / 今日计划」、空「M月D日 · 无排班」、加载「正在读取今日安排」、失败「今日安排未能读取」（照各帧）。
10. **空态去「查看通知」按钮**、文案改帧「今日暂未安排巡检，可查看历史记录。」；全部完成卡改帧「今日巡检已全部完成／N 项任务都已完成，可查看今日记录。」无按钮（照帧，AC-05；tests 无旧文案断言）。
11. **今日安排标题** 20/500 文楷＋「按开始时间」换行堆叠（原 14 右对齐），去顶部分隔线（帧无线）。
12. **页面左右内边距 16→20**（帧内容 x20）。
13. **测试适配（AC-07 记录，不删用例）**：mobile-inspection.spec 门店名断言改 `getByTestId('mobile-brand-row')` contains（品牌行合并文字，exact 不再匹配）；fixture 四任务补 name 字段；跨零点任务改 in_progress 使主卡显示时窗，时窗断言改页面级 getByText('22:00～次日 00:30')。
14. **并排图裁帧顶 48px 安全区**（端约束卡 #10 安全区留真机）；取证视口高＝帧高-48，品牌行与底栏贴齐。
15. **状态触发**：典型/逾期/打回/全部完成用真实演示数据（全部完成＝第二组织 '+done' runHistory plain 全提交）；加载/失败/空用路由拦截（仓库既有测试手法）。
16. **打回提示条**：初始 T03 检查时 today summary 没有逐条结果；会话 5 已复用焦点任务详情并按 today `dueAt` 计算宽限期，实现见下方。

## T03 首片收口（会话 4，2026-12-01）

收口时间 19:07，用时约 1.5h（含 6 轮造数取证与测试适配）。加载 skill：oil-ui-pro C:/Users/29019/.agents/skills/oil-ui-pro/SKILL.md v0.34.10（references/implementation、interaction-and-state、workspace-mobile、visual-review）；Figma 官方 figma-use／figma-design-to-code（远程 MCP，fileKey bGpPXwKvSOe9jiOLxAlATm，session 0ef797a9）；未用 figma-console。

### 七帧并排（FW_SLOT=1 FW_TODAY_FIRST_SLICE=1 FW_SCREENSHOT_MODE=demo，run13 1 passed 3.5m）

| 帧 | 节点 | 触发 | 与帧的差别（结构/组件/可见文字/状态口径） | 并排截图 |
| --- | --- | --- | --- | --- |
| 典型 | 509:793 | QH-001 真实演示日 15:20 | 主卡副行只时窗「14:30–16:00」（帧「冷柜陈列需 2 张照片」为示意，today 无逐项上传态）；沟通 3 条（帧 2 条示意）；已完成行带「· 100 分」、客区清洁逾期行带「· 67 分」（帧部分行示意省略/改写） | `.visual/step5/compare-today-typical-{390,360}.png` |
| 全部完成 | 510:511 | QH-001 路由拦截 tasks 全 submitted | 真实有分的行带「· X 分」（帧示意省略）；其余结构一致 | `.visual/step5/compare-today-all-done-{390,360}.png` |
| 空 | 510:585 | QH-001 路由拦截 tasks:[] | 无（日期钉客户端时钟到演示日 2026-11-24） | `.visual/step5/compare-today-empty-{390,360}.png` |
| 逾期 | 510:631 | QH-001 路由拦截 in_progress→submitted，使逾期客区清洁成焦点 | 大数字 04/07、进行中 0（帧 03/07、进行中 1 为示意；焦点规则进行中>逾期，取证置已提交以显逾期主卡）；主卡副行只时窗（帧「湿滑地面未按时复查」示意）；沟通条数按真实 | `.visual/step5/compare-today-overdue-{390,360}.png` |
| 打回 | 510:972 | QH-002 真实演示日 | 首次收口曾缺提示条；会话 5 已用任务详情「门封」和 today `dueAt`+1h 显示「门封被打回，17:00 前重拍」并导航到该任务详情；主卡副行、列表副行仍显示同一打回条目名 | `.visual/step5/compare-today-rework-{390,360}.png` |
| 加载 | 510:1313 | QH-001 路由拦截 today 挂起 | 品牌行门店段空（today 未返回，只显示店长名；不动数据获取）；骨架 | `.visual/step5/compare-today-loading-{390,360}.png` |
| 读取失败 | 510:1371 | QH-001 路由拦截 today 500 | 品牌行门店段空（同上）；错误态＋重试 | `.visual/step5/compare-today-error-{390,360}.png` |

### 六处修改

| # | 用户要求 | 落地 | 状态 |
| --- | --- | --- | --- |
| 1 | 打回提示条照 510:972 | today.reworkInspections 仅 inspection 级字段（id/siteId/templateId/inspectorId/status/score/submittedAt/decidedAt/createdAt），无条目名、无截止时间、无 taskId；且管理员判打回时任务未到截止，巡检单不置 rework 态，15:20 快照 reworkInspections 为空。条目名与截止时间均拿不到，按指令不改接口、不造数据 | **停下待裁决** |
| 2 | 品牌行日期用接口的今天 | 改用 tasks[0].taskDate（门店时区今天）→ formatTaskDate；无任务时回落设备时钟（取证钉到演示日）。11月24日 周二 ✓ | 做了 |
| 3 | 状态胶囊四个一行 | MobileStatusTag 加 summary 变体（左右 4/间隙 4，等效帧定宽 69/58）；汇总间隙响应式 390=20／360=12；两档四个一行 ✓ | 做了 |
| 4 | 列表状态字照稿 | 可见文字去「状态：」前缀；可访问名保留「状态：X」（MobileStatusTag accessibilityLabel）；submitted 显示词照帧/170:10 State=Completed 改「已完成」；测试 getByText→getByLabel | 做了 |
| 5 | 主卡副行照稿 | 时窗连接符 ～→–（en dash）；有打回带「· <条目>待重拍」（焦点任务详情取） | 做了 |
| 6 | 列表副行照稿 | 打回→「<条目>待重拍」；有分→「模板名 · X 分」（records 接口）；其余模板名 | 做了 |

### visual-check「三 实现页」（headingMinWeight 500，run13）

```json
[{"width":390,"url":"/today","viewport":"390×844","texts":38,"hScroll":null,"cutText":[],"overlap":["「2」×「2」"],"thinHeading":[],"fontNotLoaded":[],"smallTouch":[],"offPalette":[]},
 {"width":360,"url":"/today","viewport":"360×844","texts":38,"hScroll":null,"cutText":[],"overlap":["「2」×「2」"],"thinHeading":[],"fontNotLoaded":[],"smallTouch":[],"offPalette":[]}]
```

唯一一条 overlap「2」×「2」＝通知角标未读数 2：DIAG 实测 RN Web 把角标数字渲染成两个**完全重合**的文本层（390 同 rect x250.4/y799/w4.6/h10；360 x231.7/y799），截图上是单个正常角标，无视觉缺陷。属既有底栏组件（T02a 已验），非本任务六处修改范围，不改。其余 hScroll/cutText/thinHeading/fontNotLoaded/smallTouch/offPalette 全空。

### 收尾用例（FW_SLOT=1）

- 今日页／底栏／通知／巡检／沟通套件：30 passed；mobile-inspection 三条红已修（见决策）。records.spec.ts:508 的回归原因与修正见下方会话 5。

## T03 首片收尾（会话 5，2026-12-01）

### 第 1 项：记录页路由与错误用例

- `records.spec.ts:508` 点击“记录”Tab 后断言 URL 路径为 `/records`；FW-053 新底栏正确更新路由，没有底栏修改。
- 该用例原先按 URL 宽泛拦截所有 `/api/inspector/inspections` 请求。FW-053 今日页新增 `limit=50` 的 `useTodayListInfo` 请求，与记录页默认 `limit=10` 共用端点，导致测试响应序号串位。测试现在只对 `limit=10` 的记录页请求按顺序注入错误，既有错误断言保持不变。
- `FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/records.spec.ts -g "网络错误、接口错误显示中文提示，401 返回登录页"`：`1 passed (44.7s)`。

### 第 2 项：摘要胶囊图标

- 对照 Figma `509:793` 四个实例补入状态图标，尺寸 14px，左内边距 8px，图文间距 6px，摘要高度 28px；在 360px 视口维持单行标签。
- 并排图已重出：`.visual/step5/compare-today-typical-{390,360}.png`、`compare-today-all-done-{390,360}.png`、`compare-today-overdue-{390,360}.png`、`compare-today-rework-{390,360}.png`。QH-002 打回状态包含在重拍图中。
- `FW_SLOT=1 FW_TODAY_FIRST_SLICE=1 FW_SCREENSHOT_MODE=demo pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/today-first-slice.spec.ts`：`1 passed (3.6m)`，重出七帧双视口；视觉检查两档 `cutText=[]`、`hScroll=null`、`thinHeading=[]`、`smallTouch=[]`、`offPalette=[]`。保留已有通知角标重叠诊断 `「2」×「2」`，截图显示为单个可见角标。
- `pnpm --filter @apps/mobile typecheck`、`pnpm --filter @apps/mobile lint`：通过。

### 第 3 项：今日安排行高

- Figma 节点 `509:916` 实测 350×420；7 行各 60px，起点 y=0、60、120、180、240、300、360，无行间空隙。任务行网格为 54/231/49px 列、8px 列间距、44px 内容行＋上下各 8px；标题与副行间距 2px。第二行起的分隔线位于行顶部并计入该 60px 行高。
- 根因在今日页 `FlatList` 内容样式 `todayStyles.page.gap=16px`，该间距被重复应用在每个任务行外。行组件自身为 60px 最小高度，含 8px 上下内边距。移除列表内容容器的重复 gap，单独保留标题到列表首行 12px，未改任务行尺寸或分隔线。
- `.visual/step5/compare-today-typical-{390,360}.png`、`compare-today-rework-{390,360}.png`、`compare-today-overdue-{390,360}.png` 已重出；三态列表七行等高，分隔线只在第二行起，行间无额外空白。该轮完整七帧双视口：`1 passed (3.7m)`；visual-check 两档 `cutText=[]`、`hScroll=null`、`thinHeading=[]`、`smallTouch=[]`、`offPalette=[]`，仅有已记录的通知角标层重叠项。
- `pnpm --filter @apps/mobile typecheck`、`pnpm --filter @apps/mobile lint`：通过。

### 第 4 项：打回提示条

- today 响应任务包含 `dueAt`（`packages/shared/src/contract/tasks.ts`）；主卡焦点任务的既有详情读取返回逐条 `title` 与 `result`，不请求或改造 `reworkInspections`。
- 新增任务详情复用读取：筛出尚未过 `dueAt + 1h` 的今日任务并查已有详情，逐条找 `result=rework`；没有有效打回项则隐藏提示条。多个候选先取焦点任务，其余按重拍截止时间、任务开始时间、条目序号排序，优先当前主卡上下文并尽量保住最早到期项。提示按所选任务 `dueAt + 1h` 格式化，期限到后隐藏；按钮进入对应 `/inspection/[id]`。
- QH-002 演示日截图 `.visual/step5/compare-today-rework-{390,360}.png`：显示「门封被打回，17:00 前重拍」及「去重拍」按钮，列表与主卡仍来自同一任务条目；任务行 60px、首行无分隔线、后续行顶部分隔线。
- `FW_SLOT=1 FW_TODAY_FIRST_SLICE=1 FW_SCREENSHOT_MODE=demo pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/today-rework-notice.spec.ts`：`1 passed (1.6m)`，断言提示文案含实际 `dueAt+1h`，点击后进对应任务详情并见「门封」。
- 全七帧两视口取证及 visual-check：`FW_SLOT=1 FW_TODAY_FIRST_SLICE=1 FW_SCREENSHOT_MODE=demo pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/today-first-slice.spec.ts`：`1 passed (3.8m)`。390/360 均 `hScroll=null`、`cutText=[]`、`thinHeading=[]`、`fontNotLoaded=[]`、`smallTouch=[]`、`offPalette=[]`；保留诊断 overlap `「2」×「2」`（通知徽标两个同位文本层，截图呈现单个数字）。
- `pnpm --filter @apps/mobile typecheck`、`pnpm --filter @apps/mobile lint`：通过。

### 组合回归与最终视觉输出

- `FW_SLOT=1 FW_TODAY_FIRST_SLICE=1 FW_BOTTOM_BAR_EVIDENCE=1 FW_SCREENSHOT_MODE=demo pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/today-first-slice.spec.ts tests/mobile/today-rework-notice.spec.ts tests/mobile/bottom-bar-evidence.spec.ts tests/mobile/notifications.spec.ts tests/mobile/records.spec.ts tests/mobile/mobile-inspection.spec.ts tests/mobile/chat-url.spec.ts tests/mobile/chat.spec.ts`：`31 passed (5.1m)`；`records.spec.ts` 5/5 全绿，今日、底栏、通知、巡检和聊天路由相关用例全绿。
- 最终 `visual-check.md`「三 实现页」参数为 `headingFont: /WenKai|文楷/i`、`headingMinWeight: 500`、`minTouch: 44`、palette 来自 Figma 变量快照。输出：`390` 和 `360` 两档均 `url=/today`、`viewport=390×844 / 360×844`、`texts=42`、`hScroll=null`、`cutText=[]`、`thinHeading=[]`、`fontNotLoaded=[]`、`smallTouch=[]`、`offPalette=[]`；两档各有唯一 overlap `「2」×「2」`，即通知徽标的重复文本层诊断，截图可见单个数字徽标。
- 底栏 visual-check 覆盖店长/管理员八种选中态 × 390/360，共 16 态；每态 `hScroll=null`、`offPalette=[]`、`smallTouch=[]`。
- 所用 skill：`C:/Users/29019/.agents/skills/oil-ui-pro/SKILL.md` v0.34.10，参考 `implementation.md`、`interaction-and-state.md`、`workspace-mobile.md`；Figma 官方远程 MCP 只读，`figma-use` 前已读官方 skill，`get_metadata` 后加载 `figma-design-to-code`；未使用 figma-console。
- 会话 5 起止按执行记录约 1 小时 15 分钟。

## 交接

- 和讨论时不一样的：按 2026-12-02 用户裁定，本单元完成首片九类组件与八个基础组件，剩余 14 项留给铺开时第一个用到它的批次；选择器展开态继续使用 Expo 系统界面。
- 需要你测的：组件对照页（各组件状态与 Figma 总览帧并排）；首片店长今日待巡 390/360 七态（典型/全部完成/无任务/逾期/打回/加载/失败）。并排图在 `.visual/step5/compare-today-{typical,all-done,empty,overdue,rework,loading,error}-{390,360}.png`。

## 回修

| 日期 | 用户原话 | 状态 | 改动或去向 | 提交 |
| --- | --- | --- | --- | --- |
| 2026-12-01 | 不给令牌；Figma 变量 REST 只开放 Enterprise Full 席位，Professional 换什么令牌都是 403；改用官方远程 MCP 的 use_figma 导出 | 做了 | 已用 `use_figma` 调 `getLocalVariableCollectionsAsync()`+`getLocalVariablesAsync()` 导出 5 集合 78 变量，不用令牌不用选中 | 见 T01 提交 |
| 2026-12-01 | 快照提交进仓库放生成脚本旁边，不放 .visual/；AC-01 改成「重新导出快照再跑脚本即同步」 | 做了 | `scripts/dev/figma-variables.json` 入库；AC-01 原文已改 | 见 T01 提交 |
| 2026-12-01 | 不照 Figma code syntax 写共享名字，只生成 --fw-mobile-*；对照表进 plan，名字对不上的列出来 | 做了 | 生成 `apps/mobile/mobile-tokens.css` 33 个 `--fw-mobile-*`；对照表与 4 类不匹配已列进本 plan | 见 T01 提交 |
| 2026-12-01 | 「去重拍」提示条按新口径留在待定，到检查点一起问，不挡 T01 | 做了 | 当时记录为待定，之后用户要求复用任务详情条目与任务 `dueAt+1h`，已在 T03 实现并取证，见下方回修记录与 T03 证据 | 32f7c6d；会话 5 第 4 项 |
| 2026-12-01 | 品牌行照帧做：门店名保留、去掉门店编码、加店长姓名和日期（Asia/Shanghai，「M月D日 周X」）；组件主节点文字只是占位，可见文字以页面帧实例为准 | 做了 | AC-07 豁免列表与裁决表第 3 条已改；今日页顶部照 `509:793` 实现 | 见 T02a 提交 |
| 2026-12-01 | 打回提示条读焦点任务详情条目及 today 任务 dueAt+1h，不改接口；多条自定规则；QH-002 截图并测跳详情 | 做了 | 会话 5 增加有效打回任务详情读取与提示期限，候选顺序为焦点任务优先、其余按最早宽限截止；QH-002「门封」提示到 17:00，按钮打开冷柜任务详情 | 会话 5 第 4 项提交 |
| 2026-12-01 | 今日页顶部右上角的铃铛去掉（trailing，testID home-notifications）；通知入口留底栏「通知」Tab，测试本来就从 Tab 进，不用改测试；管理员一级页铃铛不动 | 做了 | AC-07 豁免已记；today-screen 去掉 home-notifications，通知仅底栏 Tab；核对 tests/mobile 无 home-notifications 引用，通知用例确从 Tab 进 | 见 T03 提交 |
| 2026-12-01 | 「去重拍」提示条照帧 510:972 做（进度条下方，「<条目名>被打回，<截止时间+1h> 前重拍」＋「去重拍」按钮）；先查 today 接口字段，拿不到截止时间或条目名就停下告诉我，不改接口 | 做了 | 首次核对时 today 汇总字段不足，按指令停下且未改接口。之后用户裁定可读既有任务详情的条目 `title/result` 与 today 任务 `dueAt+1h` 来实现，已在 `today-chat-entry.ts` 实现提示及跳转；QH-002 截图与按钮跳转通过，见 T03 证据 | 会话 5 第 4 项提交 |
| 2026-12-02 | 加快进度，剩余组件不在本单元做 | 做了 | AC-03、AC-04 限定为首片九类组件与八个基础组件；剩余 14 项留给铺开时第一个用到它的批次，并在本计划列明 | 本次变更 |
| 2026-12-01 | T03 首片三个 Mobile E2E 回归；修复后重截 390/360，完整 E2E、类型检查、lint 全绿；不改断言、不做 T03b | 做了 | `mobile-brand-row.tsx` 拆分门店名、分隔点、店长姓名三个节点；三条原断言均保留；双视口截图与 Mobile 全量门通过，未推进 T03b | 本次提交 |

## 决策与偏差

- 2026-12-01 用户要求：只修本次三条 Mobile E2E 回归，不开 T03b、不改断言或其他行为；因修改全页共享品牌行，收口前跑 Mobile 全量 E2E。

### 会话 4（T03 六处修改）

- **状态显示词映射（服务端→今日页可见文字）**：not_started→未开始（170:9 Not Started）、in_progress→进行中（170:3）、submitted→**已完成**（170:2 Completed；帧列表用「已完成」，不用 170:8 Submitted 的「已提交」）、overdue→逾期（170:5）。组件库 submitted 变体仍「已提交」（库 fidelity），今日页 statusLabels 映射改「已完成」。依据：用户 #4「照稿的叫法」＋帧 509:793/510:972 列表实读。
- **列表状态字可访问名**：可见文字去「状态：」前缀照稿；MobileStatusTag 加 accessibilityLabel，任务行传「状态：<词>」保留可访问名。mobile-inspection.spec.ts 四条 `getByText('状态：X')`→`getByLabel('状态：X')`（未开始/进行中/已完成/逾期），断言含义不变（仍断言该状态存在且可访问名正确）；上传用例 :723 `toContainText('状态：已提交')`→`toContainText('已完成')`（可见文字照新映射）。均 AC-07 记录，不删用例。
- **时窗连接符**：today-format.formatTimeWindow ～→–（en dash U+2013，照稿）。mobile-inspection.spec.ts:203 跨零点断言 `22:00～次日 00:30`→`22:00–次日 00:30`；任务详情页 :363 用独立 formatter 仍 ～，不动。用户 #5 明确指令。
- **品牌行日期**：MobileBrandRow 加 dateLabel 可选 prop；今日页传 formatTaskDate(tasks[0].taskDate)（接口给的门店时区今天，纯日期串取月日星期，不经设备时钟）；无任务回落 timestamp=now＋formatBrandDate（门店时区）。取证 page.clock.setFixedTime 钉到演示日，使空/加载/失败态回落也显 11月24日。用户 #2。
- **汇总胶囊尺寸**：MobileStatusTag 加 summary 变体（padH 4/gap 4，等效帧实例定宽 69/58；帧实例 primaryAxis FIXED 致文字溢右 padding，代码用 hug 等效）。间隙响应式：390=xl(20) 照帧、360=md(12) 保证 265+3×12=301≤320 一行。依据：用户 #3「照帧尺寸间距、360 一行放下、放不下按谁来定写理由」。
- **副行数据来源（不改接口，既有只读端点）**：分数取 GET /inspector/inspections?limit=50（inspectorRecordSchema.score，按 taskDate+name 配今日任务）；打回条目名取主卡焦点任务 GET /inspector/tasks/:taskId 的 items[result=rework].title（沟通入口 hook 已取该详情，复用）。**不依赖 reworkInspections**：管理员判打回时任务未到截止不会置巡检单 rework 态，演示快照 reworkInspections 为空；且同模板多班任务按 templateId 配会错配。打回副行只对焦点任务显示（演示数据其余任务无打回项）。依据：用户 #5/#6「字段从接口取」＋AC-05 沟通入口必需之延伸。
- **空态 testID**：今日页空态分支补 testID="today-task-list"，保持 mobile-inspection.spec.ts:114 用例定位（原 FlatList 恒在，新代码空态拆独立 View）。用例不删。
- **详情失败拦截计数**：mobile-inspection.spec.ts:222 详情路由 `detailAttempts===1`→`<=2`：沟通入口 hook 在今日页预取任务详情占用一次失败拦截，详情首取为第二次；断言含义不变（详情首取失败显错误、重试成功）。
- **fixture 补 name**：:222/:548 两处 today fixture 任务补 name 字段（契约 inspectorTodayTaskSchema.name 必填；旧 fixture 缺 name 致行标题 undefined）。
- **records.spec.ts:508**：三连红，非本任务改动（未动 records/路由/认证），交回用户判断，见 T03 收口。

- 2026-12-01 开单：步骤五提示词要求讨论阶段先做 Figma 变量/组件对照与 Code Connect 试探；本单元在接力线尾，这些放进执行任务 T01（开单时不做，免上游改动后失效），批准时确认此偏差。
- 2026-12-01：组件对照页范围按提示词「每个共享组件每个状态」＝Figma 组件清单全库（首片六类优先）；若用户要缩到六类＋首片所需，批准时说明。
- 2026-12-01：token 生成脚本在 `scripts/dev/`（超出提示词「只动前端/测试目录」），属开发工具，批准时确认写入范围。
- 2026-12-01：任务名显示、待提交标签为用户已批可见文字改动，按 step1 核对受影响测试，逐条记本表，不删用例。
- 2026-12-01 用户批准（原话「批准，然后直接去开新会话实施」）：本线逐单元归档——前一单元 verified 后先 Promote 并归档、工作树干净，再开下一单元会话；不沿用 relay.md「中间单元不归档、线尾批量归档」默认。线尾 FW-053 为方式 A，交接后等用户验收再归档。
- 2026-12-01 上游 FW-052 归档复核（影响 AC-05／AC-07／AC-08）：截图脚本 `scripts/dev/mobile-screenshots.mjs` 在，默认输出目录已从已归档的 FW-049 evidence 改到 `.visual/demo-day/screenshots`；`--data demo` 现在造「典型一天」（2026-11-24 15:20，21 任务、今天已判定 13）。对帧时以 `.visual/demo-day.md`「无上传到期任务的判定」为准，稿上「12 条」已标已被替换。
- 2026-12-01 上游遗留已消除：聊天气泡时间已在修正模式 `df0ca44` 修为固定 `zh-CN` + `Asia/Shanghai`，输出 `11月24日 14:42`，与总览帧 `248:376` 一致；本单元不再需要为此裁决。
- 2026-12-01 上游调查结论（影响 AC-05 帧 `510:972`）：首次调查时「去重拍」打回提示条在 `apps/mobile` 里零命中。后续用户裁定用已有任务详情及 `dueAt+1h` 实现，已在 T03 完成并通过双视口取证。
- 2026-12-01 用户开工前裁定（已改进 spec）：帧上的数字、时刻、日期、格式与 FW-052 脚本输出不一致时以脚本为准，不算偏差、不停下；AC-05 只对结构、组件、可见文字和状态；只有「帧上有、代码造不出这种状态」才进待定。据此 `.visual/demo-day.md` 新增「接口实测」一节（本月 504/459/91%/逾期37/平均78），对帧以该节为准。
- 2026-12-01 用户裁定：Professional 套餐写不进 Code Connect，AC-02 直接用 `.visual/` 映射表，T01 不再做 `get_code_connect_suggestions` 试探。
- 2026-12-01 待定项历史记录：`510:972` / `568:14` 提示条在首次调查时没有实现。随后用户指定复用已有任务详情与 today 任务 `dueAt+1h`，本单元已实现且通过 QH-002 截图和按钮跳转验证，见 T03 首片证据。
- 2026-12-01 T01 开工调查（卡点，等用户定）：变量**值**取不到。`search_design_system` 能列出变量名/key/集合（FloorWalk Color / Metrics / Typography），但不返回数值；`get_variable_defs` 报「You currently have nothing selected」，要 Figma 桌面端先选中图层；figma-console 的 `figma_get_variables` REST 与 Desktop Bridge 都失败（无 FIGMA_ACCESS_TOKEN、桥未开）。仓库里也没有登记任何 Figma 凭据键（`--env-keys` 0 缺失，workflow.conf 无 FIGMA 相关 env-group）。
- 2026-12-01 T01 待用户裁决：`scripts/dev/figma-tokens.mjs` 用什么通道拿变量值——① 用户在 Figma 桌面端选中 Foundations/Components 帧，我用 `get_variable_defs` 导出成 `.visual/figma-variables.json`，脚本从该导出生成（改 Figma 后需重导出再重跑）；② 用户提供 FIGMA_ACCESS_TOKEN，脚本直连 REST，真正「改变量重跑即同步」（新增开发脚本用凭据键，需批准）；③ 用 `.visual/figma.md` 已记录的变量表当输入（二手，最弱）。倾向 ②，其次 ①。

## 变量对照表（T01，Figma → `--fw-mobile-*`）

快照 `scripts/dev/figma-variables.json`：5 个集合 78 个变量（Color Primitives 25／Color 25／Brand 2／Metrics 24／Typography 2），由官方远程 MCP `use_figma` 调 `getLocalVariableCollectionsAsync()` + `getLocalVariablesAsync()` 导出，默认模式 Value，别名已解析。

| `--fw-mobile-*` | Figma 变量 | 生成值 | 说明 |
| --- | --- | --- | --- |
| background | color/white | #FFFFFF | 同值 |
| surface | color/white | #FFFFFF | 派生：Figma 无 surface |
| foreground | color/ink | #1F1F1F | 同值 |
| muted-foreground | color/muted | #595959 | 同值 |
| border | color/line | #F0F0F0 | 同值 |
| input | color/border-secondary | #D9D9D9 | 值变：原 global.css 覆盖成 #BFBFBF，回到 Figma |
| primary | color/primary | #1677FF | 同值 |
| primary-pressed | color/primary-pressed | #0958D9 | 同值 |
| primary-soft | color/primary-soft | #E6F4FF | 同值 |
| primary-text | color/primary-text | #0958D9 | 同值 |
| primary-tint | color/primary-tint | #E6F4FF | 同值 |
| route | color/primary | #1677FF | 派生：Figma 无 route |
| route-strong | color/primary-pressed | #0958D9 | 派生：Figma 无 route-strong |
| success | color/success | #52C41A | 同值 |
| success-text | color/success-text | #389E0D | 同值 |
| success-tint | color/success-tint | #F6FFED | 值变：原 #FFFFFF |
| success-background | color/success-tint | #F6FFED | 值变＋派生：原 #FFFFFF |
| warning | color/warning | #FAAD14 | 同值 |
| warning-text | color/warning-text | #D48806 | 同值 |
| warning-tint | color/warning-tint | #FFFBE6 | 值变：原 #FFFFFF |
| warning-background | color/warning-tint | #FFFBE6 | 值变＋派生：原 #FFFFFF |
| danger | color/danger | #FF4D4F | 同值 |
| danger-text | color/danger-text | #CF1322 | 同值 |
| danger-tint | color/danger-tint | #FFF1F0 | 值变：原 #FFFFFF |
| danger-background | color/danger-tint | #FFF1F0 | 值变＋派生：原 #FFFFFF |
| change | color/change | #722ED1 | 同值 |
| change-text | color/change-text | #531DAB | 同值 |
| change-tint | color/change-tint | #F9F0FF | 值变：原 #FFFFFF |
| pressed-background | color/primary-soft | #E6F4FF | 派生：Figma 无同名 |
| disabled-background | color/group | #F5F5F5 | 派生：Figma 无同名 |
| disabled-foreground | color/disabled-text | #8C8C8C | 同值 |
| disabled | color/disabled | #BFBFBF | 同值 |
| overlay | color/ink | #1F1F1F | 派生：Figma 无 overlay |

### 名字对不上的（列出，不自行改共享名）

- **全部 78 个变量的 code syntax 都写 `var(--fw-*)`（共享名），没有一个是 `--fw-mobile-*`。** 本单元只生成 `--fw-mobile-*`，不照 Figma 的 code syntax 写共享名；共享 `--fw-primary` 仍是钴蓝，Web 与 Mobile 管理员底栏 `admin/_layout.tsx:28` 在用，FW-054 正在改。
- Figma 无专用变量、由派生映射填的 9 个：`surface`、`route`、`route-strong`、`overlay`、`pressed-background`、`disabled-background`、`success-background`、`warning-background`、`danger-background`。
- 生成后值发生变化的 8 个：`input`（#BFBFBF→#D9D9D9）、`success-tint`/`success-background`（#FFFFFF→#F6FFED）、`warning-tint`/`warning-background`（→#FFFBE6）、`danger-tint`/`danger-background`（→#FFF1F0）、`change-tint`（→#F9F0FF）。这是「Figma 是唯一来源」的预期结果，T02/T03 对帧时按新值看。
- Figma 有、`--fw-mobile-*` 组没有的 28 个：Brand 2（logo-mark-stroke #365DE8、logo-dot #058D84）、Metrics 24（间距/圆角/字号/触控尺寸）、Typography 2（LXGW WenKai GB、IBM Plex Sans）。本单元不生成，留后续单元；组件映射表里单列。
- `apps/mobile/global.css` 原先在 `@layer theme` 里重复定义了这 33 个变量（覆盖 `packages/tokens/tokens.css`），已删除重复段改为 `@import './mobile-tokens.css'`；`packages/tokens/tokens.css` 一个字没动。

## 生成段读者清单（R38，2026-12-01 T02b 修正 2 补全）

`packages/tokens/tokens.css` 两行标记之间的 35 个 `--fw-mobile-*` 是唯一来源。读它的全部位置：

| 消费方 | 读法 | 同步/核对 |
| --- | --- | --- |
| `packages/tokens/native.json` | `generate-native.mjs` 按名取色生成 RN 适配器 | 写模式自动生成；`--check` 逐字核对 |
| `apps/mobile/mobile-tokens.json`（App 实际 import，36 处组件引用） | `generate-native.mjs` 写模式同步 `mobile`/`mobileFont` 两段，其余段保持 Mobile 自有取值 | `--check` 同时核对这两段，手改报错（T02b 修正 2） |
| Expo Web（`apps/mobile/global.css:5`） | `@import '../../packages/tokens/tokens.css'`，CSS 变量直读 | 改 tokens.css 须重启 Metro |
| `apps/web/src/styles/web-tokens.css`（FW-054） | 按名别名 `--fw-mobile-*`，不写颜色字面量 | 改名会打断 Web |

改快照一个值重跑 `figma-tokens.mjs`（自动跑 `generate-native.mjs`）→ tokens.css / native.json / App 副本三处同变；`--check` 全过。

## 组件映射表（T01，AC-02；Professional 不支持 Code Connect，用本表）

Figma Components 页 `24:4` 实读：32 个组件集 + 22 个散组件。「—」表示 `.visual/figma.md` 组件清单有登记但本轮未取到独立节点号，T02 建对照页时补齐。

| Figma 组件 | 节点 | 代码落点 | 本单元去向 |
| --- | --- | --- | --- |
| 顶部上下文行 | — | MobileTopBar `mobile-top-bar.tsx`；管理员 `admin/admin-route-header.tsx` | 首片·品牌行 |
| 返回行 / 二级页顶栏 | 720:162 | 各二级页内联 backText，无独立组件 | T02 新建 |
| 页面标题区 | — | 各页内联，无独立组件 | T02 新建 |
| 按钮 Button | 25:18 | MobileButton `manager-ui.tsx`；`primary-button.tsx` | T02 改 |
| 文字链接 | — | Pressable+MobileText 内联，无独立组件 | T02 新建 |
| 状态标签 | 569:24 等 | MobileStatusTag `mobile-status-tag.tsx` | 首片 |
| 进度条 | — | `today-progress.tsx` | 首片 |
| 任务行 | — | MobileTaskRow `mobile-task-row.tsx` | 首片 |
| 紧凑任务行 | 559:20 | `admin/admin-today-screen.tsx` 内联 | 步骤六 |
| 列表卡片 | — | MobileSurfaceCard `manager-data-ui.tsx`；AdminCard `admin/admin-ui.tsx` | T02 改 |
| 照片卡 / 拍照照片槽 | 694:62 | MobilePhotoSlot `manager-task-ui.tsx`；`task-item-card.tsx` | T02 改 |
| 判定条 | — | `admin/review-detail-screen.tsx` 内联 dock | 步骤六 |
| 改判记录 | — | `admin/review-item.tsx` 内联 | 步骤六 |
| 底部操作栏 | 230:2 | 无独立组件 | T02 新建 |
| 底部导航 | — | MobileBottomBar `mobile-bottom-bar.tsx` + `mobile-tab-button.tsx` + `notification-tab-icon.tsx` | 首片·店长四 Tab |
| 输入框 | 234:4 | MobileTextField `manager-data-ui.tsx`；`admin/admin-fields.tsx` | T02 改 |
| 选择器 | 251:22 | `admin/admin-fields.tsx`、`admin/admin-datetime-field.tsx` | T02 改 |
| 开关 | 255:14 | `mobile/mobile-switch.tsx`、`admin/admin-fields.tsx`（由模板页 AdminToggle 调用） | T03b |
| 空状态 | — | MobileEmptyState `mobile-empty-state.tsx`；`empty-illustration.tsx` | T02 改 |
| 加载状态 | 253:14 | 各页内联文案，无独立组件（T02 新建 `mobile-loading-state.tsx`） | T02 新建 |
| 错误状态 | 254:12 | `error-banner.tsx`、`notification-error-header.tsx` | T02 改 |
| 确认弹窗 | 250:17 | ConfirmAction `admin/admin-ui.tsx` | T02 改 |
| 底部弹层 | 252:26 | 无独立组件 | T02 新建 |
| 入口行 | 246:2 | MobileListRow `mobile-list-row.tsx`；`admin/admin-home-screen.tsx` | 首片 |
| 检查项行 | 239:328 | `task-item-card.tsx` | 步骤六 |
| 审核项卡 | — | `admin/review-item.tsx` | 步骤六 |
| 自评选项 / 拍照自评 | 228:307 / 694:85 | `task-item-card.tsx` 内联 | T02 改 |
| 分数徽标 | — | `review-score-ring.tsx` | T02 改 |
| 分段切换 / 看板维度切换 | 223:8 / 577:28 | `admin/admin-dashboard-screen.tsx` 内联 | 步骤六 |
| 复选框 | 247:18 | `mobile/mobile-checkbox.tsx` | T03b 新建；当前无真实页面调用 |
| 聊天气泡 | 248:27 | `chat-message-row.tsx` | T02 改 |
| 头像 | 249:30 | `profile-presentation.tsx` | T02 改 |

### 代码有而 Figma 无 / Figma 有而代码无（删留单列）

- **Figma 有、代码无独立组件**（T02 需新建）：返回行/二级页顶栏、页面标题区、文字链接、底部操作栏、底部弹层、加载状态、复选框。
- **Figma 有、此前代码里零命中**：`打回提示条 / 主按钮 568:14`（「去重拍」）按后续用户裁定复用既有详情数据，在 `today-chat-entry.ts` 实现并由 T03 QH-002 双视口证据验证，未改接口。
- **Figma 组件集里超出「确认后的组件清单」的**：多行文本框 `341:3253`、菜单行 `375:15`、每日完成率与平均分折线图 `558:535`、通知行 `650:41`、审核队列卡 `650:72`、模板检查项块 `695:151`、日程任务卡 `695:203`、日程方案卡 `695:221`、跳过区间卡 `695:244`、门店日程卡 `695:267`、批量选用方案卡 `696:183`、批量跳过日期卡 `696:226`、系统选择器示意 `696:263`、系统键盘示意 `696:227`、选项图标 `736:325`、资料选项行 `736:356`、资料头卡 `736:376`、本月统计卡 `736:396`、认证品牌页头 `735:185`、资料字段行 `735:186`、资料分区标题 `735:187`、概览数字 `559:12`、门店进度表头 `559:15`、指标明细行 `560:12`、现场告警行 `569:13`、区域标题 `569:18`、看板文字入口 `569:21`、门店无任务 `569:26`、记录列表行 `650:15`、模板列表行 `695:222`、页首成功提示 `695:228`。这些属步骤六各页，本单元对照页不摆。
- **代码有而 Figma 组件库无**：`notification-bulk-read-button.tsx`、`notification-provider.tsx`、`session-provider.tsx`、`today-provider.tsx`（Provider 非视觉组件，保留）；`auth-brand.tsx`/`brand-mark.tsx` 对应 Figma「认证品牌页头 `735:185`」与品牌色变量，保留。
- 2026-12-01 T01 回修（用户指出两份来源）：`--fw-mobile-*` 原先在 `packages/tokens/tokens.css`（手写）与 `apps/mobile/mobile-tokens.css`（生成）各一份，而 `generate-native.mjs` 只读 tokens.css、Web 的 web-tokens.css 也别名 tokens.css 这一组——改 Figma 只有 Expo Web 上的 Mobile 会变，原生端与 Web 停在旧值，AC-01 不成立。已改成一份：脚本直接写 tokens.css 的生成段。
- 2026-12-01 **生成段的变量名不能改，Web 在别名**：`packages/tokens/tokens.css` 两行标记之间的 33 个 `--fw-mobile-*` 名字是对外契约——`packages/tokens/generate-native.mjs` 按名取色生成 `native.json`，FW-054 的 `apps/web/src/styles/web-tokens.css` 也按名别名。改值可以（重跑脚本），**改名会同时打断原生端与 Web**。
- 2026-12-01 实测坑：改 `tokens.css` 后 Expo Web **热重载不会重新转换 CSS**（Metro 日志只 `Bundled … (1 module)`），浏览器 reload / 加 query 都拿旧值；必须 `proc.mjs stop/start metro` 重启才生效。验证 AC-01 三处同步时按此办。
- 2026-12-01 并发纪律（用户要求）：Web 那边在跑重任务时，Mobile 的 E2E 与打包不同时起；起之前先查有没有别的会话在跑构建，有就等它跑完。本次验证前查过：槽位端口无监听、可用内存 70GB。
- 2026-12-01 用户裁定 T02 收窄：只改首片六类＋7 帧里出现的空/加载/出错三类，对照页先只摆这 9 类；过了就做 T03 首片，其余共享组件新增 T03b 排在 T03 之后、T04 之前。**AC-03 不改**（原文本就写「六类优先」），只改任务表。依据 `F:\project\workflow\tool\visual.md` 步骤五（R35、R37）：「任务顺序：变量和映射 → 首片用到的组件和对照页 → 首片 → 其余共享组件补进对照页 → 交接前自查 → 最终代码审查。首片之前不改首片用不到的组件。」先打通首片，再铺剩下的组件。
- 2026-12-01 用户裁定（不再问）：`--fw-mobile-*` 是新方向自己的一组，Web 有意别名到它，tint **不等两端统一**。Mobile 现有页面状态底色变浅是预期结果，T02/T03 对帧按新值看。
- 2026-12-01 T02 进行中（1/9）：**状态标签**已照组件集 `170:10` 改好——实测规格 28 高／左右 8／间隙 6／圆角 6／图标 14／11px Bold；代码原间隙 4 改 6、文字加 700、`pending`（待审）由 muted+disabledBackground 改为 primary+primaryTint（稿 #e6f4ff/#0958d9），并补 `passed`（通过）变体。十态背景/文字全部落在生成的 `--fw-mobile-*` 上。`typecheck`／`lint` 通过。
- 2026-12-01 T02 剩余：底栏 `211:4`（8 变体）、顶部品牌行 `205:3`、任务行（`173:5` 列表内的行／`559:20` 紧凑行）、进度条 `173:4`、入口行 `246:2`、空状态 `173:9`、加载状态 `253:14`、错误状态 `254:12`，以及 `__DEV__` 守卫的组件对照页与同视口并排截图。九类主节点已全部定位。
- 2026-12-01 T02 前置纯搬移（不含视觉改动）：`manager-ui.tsx` 412 行、加底栏与品牌行必超 eslint 400 上限，先拆再加。搬出 `mobile-top-bar.tsx`（MobileTopBar）、`mobile-bottom-bar.tsx`（MobileBottomBar）、`mobile-status-tag.tsx`（MobileStatus + MobileStatusTag）、`mobile-list-row.tsx`（MobileListRow）、`mobile-empty-state.tsx`（MobileEmptyState）、`mobile-task-row.tsx`（MobileTaskRow）；`manager-ui.tsx` 只留 MobileText / MobileButton / toneColors（171→约 150 行），`manager-data-ui.tsx` 留 MobileTextField / MobileSurfaceCard，`manager-task-ui.tsx` 留 MobilePhotoSlot。导出名不变，24 处引用只改 import 路径；`toneColors` 由私有改为导出供状态标签使用。进度条 `today-progress.tsx`、读取失败 `error-banner.tsx` 本来就独立，未动；加载态代码里还没有独立组件，T02 新建。typecheck / lint 通过，行为与样式零改动。上表代码落点已同步。
- 2026-12-01 T02 进度 3/9：状态标签 `170:10`（`d3ece38`）、底栏 `211:4`（`ebd827d`）已照稿改好。底栏实测规格：390x61、白底、顶 1px #f0f0f0；Tab 98x60、上内边距 8、间隙 2；图标胶囊 44x28 圆角 10、选中填 primary-soft；图标 20；文字 11px/13.75、选中 #0958d9 Bold、未选 #595959 Regular。代码原为 64 高、minHeight 56、paddingVertical 4、无胶囊、选中用 primary、字重恒 400，均已改；`useTabColors` 补 `mobilePrimaryText`/`mobilePrimarySoft`。管理员 `admin/_layout.tsx` 未动（非目标）。
- 2026-12-01 **停一次（改产品的）**：品牌行 `205:3` 稿为 Logo 34x34 ＋「青禾便利」（商家名）＋右对齐日期，行高 36、间隙 8；而 `today-screen.tsx:186-199` 现在渲染的是 BrandMark 40 ＋**门店名 ＋ 门店编码**。把门店名/编码换成商家名/日期属于「改用户可见的业务文字」。裁决表 #3 与 AC-06 已批「品牌行用于首片」，但 AC-07 的可见文字豁免只点名了任务名显示与待提交标签，没点名品牌行换字段。**需用户确认：今日页顶部由「门店名＋编码」改为「商家名＋日期」是否照裁决表执行**，确认后再改。
- 2026-12-01 T02 未做（6/9）：品牌行（等上一条裁决）、任务行 `173:5`/`559:20`、进度条 `173:4`、入口行 `246:2`、空状态 `173:9`、加载状态 `253:14`（代码尚无独立组件）、错误状态 `254:12`；`__DEV__` 组件对照页与同视口并排截图、visual-check「三 实现页」输出均未产出。
- 2026-12-01 用户裁定拆法：**先建对照页骨架再逐个改组件**，每个组件的改动与它的并排截图、visual-check 输出在同一个提交里，不攒到最后。T02 拆成 T02a（骨架＋状态标签／底栏／品牌行／任务行／进度条）与 T02b（入口行／空／加载／读取失败），AC 不改。本会话做到 T02a 收口。
- 2026-12-01 T02a 进行中：对照页骨架与取证链已建（`app/dev-components.tsx`、`tests/mobile/component-gallery.spec.ts`、`scripts/dev/visual-check-page.js` 逐字取自 visual-check.md「三 实现页」）。取证模式 `FW_COMPONENT_GALLERY=1`，产物在 `.visual/step5/`。状态标签已进对照页并出并排图。**底栏尚未进对照页**——它由路由 `tabBar` 渲染，需要构造 `BottomTabBarProps` 或改从真实页面取图，下一步解决。
- 2026-12-01 并排图可见差：已改判图标 Figma 用循环箭头，代码用 `ArrowLeftRight`；其余九态形状与配色一致。按裁决表自定为「照稿换图标」，留待底栏进页后一并改。
- 2026-12-01 T02a 根底色（1/5）：offPalette 的 #F2F2F2 **不是组件色，也不是 Expo 根视图默认色**，是 expo-router 内置 react-navigation 的 `DefaultTheme.colors.background`（`build/react-navigation/native/theming/DefaultTheme.js`），由 `elements/Screen` 外层的 `Background` 画出来。先试的「按屏 `contentStyle` 覆盖」无效——`contentStyle` 只落到内层 `styles.contentContainer`，Background 拿的是主题色。改为在 `app/_layout.tsx` 用 `ThemeProvider` 把主题的 `colors.background` 绑到 `tokens.mobile.background`，其余主题色不动。影响面：全 App 的 Screen 背景由 #F2F2F2 变 #FFFFFF；各页本来就自绘 `tokens.mobile.background`，可见变化只在页面未覆盖处，属视觉还原不改行为，按「谁来定」的「有客观依据的」自定。对照页 ScrollView 的写死 #FFFFFF 一并改成变量（AC-01）。
- 2026-12-01 取证脚本增强：`component-gallery.spec.ts` 在 visual-check 之外补 `offPaletteElements`（颜色＋元素路径，按可见性与尺寸过滤），因为原脚本只给颜色和 14 字文本，定位不到是哪个容器。本轮靠它才找到 Background。
- 2026-12-01 T02a 底栏（2/5）**根因坑**：`use-tab-colors.web.ts` 是 Web 平台覆盖文件，Metro 优先解析它。上一轮补的 `mobilePrimaryText`/`mobilePrimarySoft` 只进了 `.ts`，Web 版没有 → `tabBarActiveTintColor: undefined` 让 react-navigation 回落 `DefaultTheme.colors.primary` #007AFF，胶囊 `backgroundColor: undefined` 不画。已给 Web 版补 `mobilePrimary`/`mobilePrimaryText`/`mobilePrimarySoft` 三个 `var(--fw-mobile-*)` 键。已写进 `docs/pitfalls.md`。
- 2026-12-01 T02a 底栏图标照稿换：`211:2` 的今日待巡是日历带勾、记录是文档带行，代码原为 `ClipboardCheck`/`ListChecks`，改成 `CalendarCheck`/`FileText`。**残留差**：稿图标是内缩约 1px、直角外框的自绘版本（已导出 SVG 逐点核对），lucide 是圆角外框、外扩 1px，同族但不逐点相同；不为四个图标引入 bespoke SVG 资产，按「项目已有先用」保留 lucide。通知 Bell、我的 UserRound 与稿同形。
- 2026-12-01 T02a 状态标签「已改判」图标：导出稿 `167:3` 的 SVG，路径与 lucide `refresh-cw` 逐点一致（1.75/7/12.25/4.667/9.333 全部对得上），`ArrowLeftRight` 改 `RefreshCw`。这是上一轮登记「留待底栏进页后一并改」的那条。
- 2026-12-01 T02a 底栏取证方式：`tablist` 是底栏内层容器，外层才带 1px 顶边框与白底，截图取 `getByRole('tablist').locator('..')`，尺寸 390×61 与稿一致。探针另记外层 Tab 容器尺寸：98×60（内层按钮 52 = 60 − 上内边距 8），与稿「Tab 98x60、上内边距 8」一致。
- 2026-12-01 **管理员底栏与稿的差（非目标，留步骤六）**：稿 Admin 四变体是今日/审核/管理/我的，代码是五 Tab（多「通知」，裁决表 #2 已定通知移到右上铃铛）；选中色 #1677FF 不是 #0958D9；文字 10px/400 不是 11px/700（Web 版 hook 缺 `mobileTabTextSize`，本单元不补，补了会改到非目标的管理员底栏）；无图标胶囊；Tab 78 宽（五等分）。`admin/_layout.tsx` 一个字没动。
- 2026-12-01 **真实页面 visual-check 的 38 条页面级问题（本任务不改，逐条登记）**：① thinHeading 14 条——`巡检记录`/`通知`/`我的`/`今日门店`/`审核`/`管理` 六个页标题字重 400，因为 `MobileText role="title"` 用 LXGW WenKai GB 且只打包了 Regular 一份字重（端约束卡 #7），要 600 得先定「加字重文件还是换标题字体」，属方向决定，留 T03 一起问；② overlap 20 条——`统计门店1`/`STAT-1` 与页标题重叠（二级页页头结构），profile 页还有 `今日待巡`×`统`/`店长`/`统计门店1` 与 `今天没有巡检任务。`×`提交`；③ cutText 4 条——profile 页登录名（fixture 的长邮箱）文字宽 416/365 超框 284/254。三类都在 records／notifications／profile／admin 各页，不在本任务的组件范围内，留 T03（首片）与步骤六（其余页面）。
- 2026-12-01 T02a 品牌行（3/5）：新建 `mobile-brand-row.tsx`，两个角色变体（店长＝门店名　·　店长 姓名；管理员＝组织名），可见文字照首片帧 `509:793` 里的实例 `509:794`，不照组件主节点 `205:3` 的占位。稿用的是全角空格 U+3000，代码写成 `\u3000` 转义（eslint `no-irregular-whitespace`）。日期格式化 `formatBrandDate` 加进 `today-format.ts`，按门店时区输出「M月D日 周X」，实测 2026-11-24T15:20+08:00 → `11月24日 周二`。
- 2026-12-01 T02a 品牌行**与稿的差（Logo 颜色）**：稿 Logo 用 Brand 集合的 `logo-mark-stroke #365DE8` 与 `logo-dot #058D84`，代码 `BrandMark` 用 `primary #1677FF` ＋ `accent #722ED1`，并排图上肉眼可见（F 偏亮、点偏紫）。这两个变量在 T01 快照里但没生成进 `--fw-mobile-*`（变量表已登记「Brand 2 留后续单元」）。本任务不为两个颜色扩生成脚本与 tokens 契约，尺寸照稿改成 34，颜色差留后续单元。
- 2026-12-01 T02a 品牌行自定：① 组件宽度自适应，样张 `maxWidth: 350`——390 档与稿同宽，360 档 328；② 稿文字 `nowrap`，代码给门店名 `numberOfLines={1}` + `flexShrink: 1`，窄档长门店名省略而不是把日期挤出去；③ 留 `trailing` 可选插槽，裁决表 #3 已批「管理员一级页加铃铛」，落点就是品牌行，与 `MobileTopBar` 既有 trailing 模式一致，本单元不接。
- 2026-12-01 T02a 边界：**品牌行本任务不接进今日页**。页面替换属 T03 首片；`today-screen.tsx` 现在仍是 BrandMark 40 ＋ 门店名 ＋ 门店编码，用户已批的「去掉编码、加店长名与日期」在 T03 落地。
- 2026-12-01 并排图格式改成上下堆叠（Figma 在上、实现在下）：原来左右并排，350 宽的组件两图高度不同、基线错开，不好逐行比。状态标签那张同批重出，内容不变。
- 2026-12-01 T02a 任务行（4/5）照 `173:5` 实测改：行高 68→60、时间列 48→54、时间 12px→11px/16.5、标题 14px Regular→**12px Bold/18**、副行 12px→11px/16.5、正文两行间隙 4→2；列间隙 8 与上下内边距 8 原本就对。
- 2026-12-01 T02a 任务行分隔线：稿画在第 2 行起的**顶边**（`96:16`/`96:26` strokeTopWeight 1，首行无描边），代码原来每行画底边、末行外侧多一条线。改成 `first` prop 控制顶边；`today-screen.tsx` 的 `renderItem` 传 `first={index === 0}` —— 只是给改过的组件接线，避免首行上方多一条线，不做页面还原（页面属 T03）。
- 2026-12-01 T02a 状态标签加 `variant` 轴：`default`（组件库 `170:10`，带图标 28 高）／`plain`（`173:5` 行内纯文字 28 高、49 宽）／`compact`（`559:20` 状态底 `559:24`，70×24 无图标）。**稿里任务行与紧凑行的标签都是手绘 FRAME，不是 `170:10` 的实例**，三处形态不一致；按「谁来定」的「定稿 > 现有代码」照各自行内稿做，用变体表达而不是在使用处覆盖样式。组件库那一版（对照页状态标签节）一个字没改。
- 2026-12-01 T02a 紧凑任务行：新建 `mobile-compact-task-row.tsx`，**只做组件与对照页，不接 `admin/admin-today-screen.tsx`**（组件映射表已定该页留步骤六）。时间照稿用 en dash「07:30–08:00」，不是代码 elsewhere 的全角波浪号；这是稿的可见文字，页面接线时再按 FW-052 输出对齐。
- 2026-12-01 T02a 进度条（5/5）：`173:4` 画的就是那根 8px 轨道，代码里它埋在 `TodayProgress`（还含「今日进度」标题与四个汇总标签）里。抽出 `mobile-progress-bar.tsx` 只承载轨道，`TodayProgress` 调它；页面版标题与汇总的排布属 T03，本任务不动。
- 2026-12-01 T02a 进度条照稿改：段间隙 4→**0**、段圆角 pill→**0**、外层补 pill 圆角＋`overflow: hidden`＋底色 `color/group`（`--fw-mobile-disabled-background` #F5F5F5）、段 `minWidth` 6→0 让七段严格等分。`today-screen.styles.ts` 的 `progressTrack`/`progressSegment` 两条随之删除。
- 2026-12-01 **T03 待定（本任务不动，检查点一起问）**：首片帧 `509:793` 的一级页顶部只有品牌行，通知只出现在底栏 Tab（`562:1991` 是 Tab 图标带角标）；代码 `today-screen.tsx` 的 `homeHeader` 另有右上铃铛 `home-notifications`，且 `notifications.spec.ts`「店长从通知角标打开打回条目」等用例依赖它。去掉铃铛属「去掉操作」＋改测试依赖，按「谁来定」是改产品的，留 T03 停下问用户，本任务不动。

## 确认清单中留给铺开的 14 个组件

以下组件不在本单元做，留给铺开时第一个用到它的批次。

| # | 组件 | 确认的变体与状态 | 后续批次触发点 |
| --- | --- | --- | --- |
| 1 | 列表卡片 | 默认、选中、按下、加载占位、错误提示 | 首个使用列表卡片的页面批次 |
| 2 | 照片卡 | 空位、已拍、上传中、上传失败/重试、照片加载失败 | 首个使用照片卡的拍照页面批次 |
| 3 | 判定条 | 待审、提交中、通过、不合格、打回、已改判、锁定/过期 | 首个使用审核判定条的页面批次 |
| 4 | 改判记录 | 首次判定、后续改判、无历史 | 首个展示改判历史的审核页面批次 |
| 5 | 底部操作栏 | 主次操作、提交中、禁用、安全区示意 | 首个使用底部操作栏的任务或审核页面批次 |
| 6 | 确认弹窗 | 确认、取消、危险操作说明 | 首个需要确认弹窗的页面批次 |
| 7 | 底部弹层 | 默认、键盘可见、提交中、错误 | 首个使用底部弹层的页面批次 |
| 8 | 检查项行 | 编号、名称、要求说明；默认、当前项、已完成 | 首个使用检查项行的巡检页面批次 |
| 9 | 审核项卡 | 编号/检查项名、判定标签、0/1/多张照片、说明/提交人时间/改判记录；待审、通过、不合格、打回、已改判、当前项 | 首个使用审核项卡的审核详情批次 |
| 10 | 自评选项 | 符合/未符合；未选、已选、禁用 | 首个使用自评选项的巡检页面批次 |
| 11 | 分数徽标 | 圆形及格/不及格；行内大数字分数 | 首个使用分数徽标的记录或审核页面批次 |
| 12 | 分段切换 | 2 段、3 段；选中、未选中、禁用 | 首个使用分段切换的列表页面批次 |
| 13 | 聊天气泡 | 对方、自己、图片消息、发送中、发送失败；发送人和中文格式时间 | 首个使用聊天消息的沟通页面批次 |
| 14 | 头像 | 文字头像、图片头像；两种尺寸 | 首个使用头像的页面批次 |

## T03b 执行记录（2026-12-02）

按用户要求逐组件提交。每行记录真正被页面引用的实现、引用该实现的文件数、状态差异、提交和双视口对照图。Figma 组件状态来自远程 MCP 截图；组件页源图为灰底，能找到页面帧实例时同时列出白底实例。所有 Playwright 运行使用 `FW_SLOT=1`。

| 组件 | Figma 节点 | 页面引用实现（定义位置；引用文件数） | 差别与改动 | Figma 未画变体 | 对照截图 | 提交/测试 |
| --- | --- | --- | --- | --- | --- | --- |
| 按钮 | `25:18`（主按下 `25:4`、次按下 `25:10`、加载 `25:6`、禁用 `25:16`）；登录帧实例 `739:320` | `MobileButton` [`manager-ui.tsx:73`](../../../apps/mobile/components/mobile/manager-ui.tsx)（16 个调用文件）；`PrimaryButton` [`primary-button.tsx:22`](../../../apps/mobile/components/mobile/primary-button.tsx)（14 个调用文件） | 两个被页面使用的实现统一 44 高、最小宽 152、圆角 10、横向留白 16、间隙 8、文案 14/500；主按钮按下 #0958D9，次按钮按下 #1677FF 白字，危险按钮按下保持 #FF4D4F；加载环 16；延续页面容器对按钮宽度的拉伸 | 无（确认清单未列按钮聚焦态） | `.visual/step5/compare-button-{390,360}.png`；组件状态灰底 `.visual/step5/figma/25-18.png`，页面实例白底 `.visual/step5/figma/739-320.png`；登录页检查 `.visual/step5/button-login-{390,360}.png` | `FW_SLOT=1 FW_COMPONENT_GALLERY=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/component-gallery.spec.ts`：1 passed；visual-check 两档全空；`FW-053: align mobile buttons with Figma` |
| 文字链接 | `188:2`（默认）；白底帧 `186:2`；登录帧文字链接 `739:322` | `MobileTextLink` [`mobile-text-link.tsx:9`](../../../apps/mobile/components/mobile/mobile-text-link.tsx)，由 [`login-screen.tsx`](../../../apps/mobile/components/mobile/login-screen.tsx) 与 [`password-recovery-screen.tsx`](../../../apps/mobile/components/mobile/password-recovery-screen.tsx) 引用（2 个页面文件） | Figma 库态为白底描边行、蓝色文字与右箭头；登录/找回页实例是无容器文字链接。新增容器态供库组件展示，页面沿用原位内联形式；保留文字、访问名称和原路由 | Figma 单节点只有默认态；按端约束卡 #12 补按下、聚焦、禁用 | `.visual/step5/compare-text-link-{390,360}.png`；组件页态图 `.visual/step5/figma/188-2.png`、白底链接帧 `.visual/step5/figma/186-2.png`；真实页面 `.visual/step5/text-link-{login,recovery}-{390,360}.png` | `FW_SLOT=1 FW_COMPONENT_GALLERY=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/component-gallery.spec.ts`：1 passed；visual-check 两档全空；`764a8e2` + `f4d85c5`（可访问名称定位修复） |
| 返回行 | `173:12`；二级页帧实例 `739:340`（含标题区） | `MobileBackRow` [`mobile-back-row.tsx:10`](../../../apps/mobile/components/mobile/mobile-back-row.tsx) 复用在 `MobileTopBar` [`mobile-top-bar.tsx:9`](../../../apps/mobile/components/mobile/mobile-top-bar.tsx)（6 个页面文件）、`AdminRouteHeader` [`admin-route-header.tsx:7`](../../../apps/mobile/components/mobile/admin/admin-route-header.tsx)（1 个 admin-ui 调用文件）、`AdminPage` 内联页头 [`admin-ui.tsx:116`](../../../apps/mobile/components/mobile/admin/admin-ui.tsx)（10 个 AdminPage 使用文件） | 原实现只有文字，补左侧返回箭头；默认无底色，按下用 primarySoft，聚焦叠 2px primary 描边；保留原可见文字、访问名称和返回动作，保留现有横向页头布局 | Figma 只画默认态；按端约束卡 #12 的移动导航成品态参照补按下与聚焦 | `.visual/step5/compare-back-row-{390,360}.png`；组件页默认灰底 `.visual/step5/figma/173-12.png`，白底二级页帧 `.visual/step5/figma/739-340.png`；巡检记录详情 `.visual/step5/back-row-task-detail-{390,360}.png` | `FW_SLOT=1 FW_COMPONENT_GALLERY=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/component-gallery.spec.ts`：1 passed；visual-check 两档全空；`FW-053: align mobile back row with Figma` |
| 页面标题区 | `208:3`（常规 `208:2`、带数字 `173:3`）；个人页实例 `740:542` | `MobilePageHeading` [`mobile-page-heading.tsx:7`](../../../apps/mobile/components/mobile/mobile-page-heading.tsx)，用于 `MobileTopBar` [`mobile-top-bar.tsx:44`](../../../apps/mobile/components/mobile/mobile-top-bar.tsx)（6 个页面文件）和 `AdminRouteHeader` [`admin-route-header.tsx:7`](../../../apps/mobile/components/mobile/admin/admin-route-header.tsx)（经 admin-ui 供 10 个 AdminPage 使用文件） | WenKai Medium 20/25 标题、IBM Plex Sans Regular 12/18 副标题与 14/21 数字摘要；组件支持纯标题、标题+副标题、标题+数字摘要；外层结构与路由不变。数字摘要使用已打包 Semibold 600，Figma Bold 700 当前未随 App 注册 | 无；纯标题参考实际白底页面实例 `740:542` | `.visual/step5/compare-page-heading-{390,360}.png`；Figma 组件集灰底 `.visual/step5/figma/208-3.png`、页面实例白底 `.visual/step5/figma/740-542.png`；巡检记录详情 `.visual/step5/page-heading-record-detail-{390,360}.png` | `FW_SLOT=1 FW_COMPONENT_GALLERY=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/component-gallery.spec.ts`：1 passed；复跑后 visual-check 两档全空；`FW-053: align mobile page heading with Figma` |
| 输入框 | `234:4`（空 `234:2`、聚焦 `370:6`、已填 `370:11`、错误 `370:16`、禁用 `370:22`）；登录帧实例 `739:310` | 新增并被真实页面引用的 `MobileTextInput` [`mobile-text-field.tsx:7`](../../../apps/mobile/components/mobile/mobile-text-field.tsx)：登录、找回密码、改密 3 个页面文件；`AdminField` [`admin-fields.tsx:7`](../../../apps/mobile/components/mobile/admin/admin-fields.tsx)：定义处与 10 个页面调用文件 | Figma 输入框 48 高、14px 字号、圆角 10、描边 1、左右 padding 12。统一认证字段与 AdminField 的字号、边框、圆角、高度和内边距。错误态挂字段下；认证错误文案、管理员校验和提交行为保持原样；检查的记录详情页布局无变化 | 无（确认清单状态均由节点覆盖）；页级错误不属于输入框 | `.visual/step5/compare-input-field-{390,360}.png`；灰底组件 `.visual/step5/figma/234-4.png`，登录页白底实例 `.visual/step5/figma/739-310.png`；真实页面 `.visual/step5/input-{login,admin-template}-{390,360}.png` | `FW_SLOT=1 FW_COMPONENT_GALLERY=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/component-gallery.spec.ts`：1 passed；visual-check 两档全空；`FW-053: align mobile input fields with Figma`，提交 `d8665ef` |

上次会话停点时，选择器、开关、复选框的临时实现已从代码与对照页移除，用户裁决选择器保留 Expo 系统 Picker 后，本次已按限定范围完成这三项并取证，见 T03b 交付记录。

上次会话停点验证记录：候选实现尚未清理时 `FW_SLOT=1 python scripts/gate.py mobile-types mobile-lint` 曾通过，组件对照用例曾通过，Admin 模板和日程既有 E2E 曾复跑通过。这些只代表当时的临时实现；本次重新复现并修复 AdminField 回归，完成 T03b 与 T04，最终验证留给 T05。

上次会话用时无法准确回溯，开工时未记录本地起始时刻；本次会话开工时间记录为 2026-12-02 10:51 Asia/Shanghai，收口时补记。

### T03b 决策与偏差

本会话加载 `C:/Users/29019/.agents/skills/oil-ui-pro/SKILL.md` v0.34.10 及 `references/component.md`、`references/interaction-and-state.md`、`references/workspace-mobile.md`；Figma 使用官方远程 MCP `figma-use`，文件 `bGpPXwKvSOe9jiOLxAlATm`，session `736b92e4-2a17-43a4-ad15-719f4372b9ad`。每次 `use_figma` 调用均带 `skillNames: figma-use`。

| 日期 | 组件 | 决定 | 依据与影响 |
| --- | --- | --- | --- |
| 2026-12-02 | 按钮 | 保留 `MobileButton` 和 `PrimaryButton` 两个现有实现，各自按 Figma 共用的按钮外观同步；次按钮按下显示主蓝底白字，危险按钮按下保持危险红；保留父布局拉伸按钮的能力，同时给组件默认宽度 152 | Figma `25:4`、`25:10`、`25:14` 与页面实例 `739:320`；不改页面布局、操作或文字 |
| 2026-12-02 | 文字链接 | 单一组件增加 `contained` 展示态和 `inline` 页面态；页面链接去掉原紫色，统一蓝色主文字，保留现有路由与名称。由于 `188:2` 只画默认态，使用 antd-mobile link 按钮的按下反馈方式，并用现有变量实现按下、2px 聚焦环、禁用灰态 | Figma `188:2`、`186:2`、登录帧 `739:322`；确认清单状态；端约束卡 #6/#12；只改变样式，不改变页面布局或操作 |
| 2026-12-02 | 返回行 | 抽成共享 `MobileBackRow`，供移动二级页、管理员包装页和 AdminPage 回退控件复用；加 Figma 左箭头和状态样式，保留每处既有文字/可访问名/回退回调，外层标题排布不变 | Figma `173:12`、`739:340`；确认清单状态；端约束卡 #6/#12；真实巡检记录详情页 390/360 截图检查 |
| 2026-12-02 | 页面标题区 | 抽出真实页面共用标题组件，组件状态分别显示纯标题、标题副标题和标题加数字摘要；字体/字号/行高按 Figma，保留页面提供的标题、副标题和访问标题 | Figma `208:3` 的 `208:2`/`173:3` 与个人页白底实例 `740:542`；实际巡检记录详情页截图核对 |
| 2026-12-02 | 页面标题区数字摘要字重 | Figma 摘要数字为 IBM Plex Sans Bold 700；当前 Mobile 已打包 Regular/Medium/SemiBold，没有注册 Bold，沿用已加载 SemiBold 600，未增加字体注册或 token | Figma `173:3`；现有 `mobile-tokens.json` `font.sans` 只有 400/500/600 |
| 2026-12-02 | 选择器展开态 | 本批停止。确认清单要求展开，但 Figma 无该状态帧，当前 AdminSelect 使用 Expo 原生 Picker 系统菜单。曾试做静态选项列表预览，未作为交付，代码和截图均已清理；这类预览不能作为真实展开态并排证据 | 需要用户裁决如何验收真实系统菜单或是否批准改变控件实现；裁决前不继续选择器、开关和复选框 |
| 2026-12-02 | 选择器 | 用户裁定：保留 Expo 系统 Picker，不自绘展开菜单；只还原收起态的未选、已选、错误和禁用样式，展开态记「系统界面，不做并排比对」 | 用户本次指令；端约束卡第 9 条；Figma `251:22`、已选变体 `251:11`；不改变选项、值或页面操作 |
| 2026-12-02 | 选择器状态样式 | 收起态 40px 高、6px 圆角、12px 内边距；错误文本用 dangerText，禁用用 disabled 背景。原生 Picker 透明覆盖在视觉层上，44px 高度保留点击目标 | Figma `251:6`、`251:11`、`251:16`、`251:21`；移动端触控区约束 |
| 2026-12-02 | 开关 | Figma 开关 `255:7` 的原始 fills 与截图显示白色轨道，但变量别名解析到 `color/primary` #1677FF，禁用开态也显示蓝色。按变量契约采用蓝色开态，保持开关状态可见；Figma 原始填色和变量绑定存在差异，已记录 | Figma `255:7`、`255:13`、`VariableID:19:2` → `VariableID:18:2`；当前 tokens.mobile.primary 为 #1677FF |
| 2026-12-02 | 开关缺失聚焦态 | 参考 antd-mobile 5.43.0 的 switch CSS：51×31、圆角轨道、主色开态、灰色关态和白色滑块；该 CSS 没有聚焦样式，按项目现有控件方式补 2px 主色焦点环，给键盘焦点清楚反馈 | Figma `255:14` 未画聚焦变体；移动端约束至少 44 触控目标；组件对焦态使用主色 tokens |
| 2026-12-02 | 复选框 | 照 Figma 实现未选、已选、部分选中、禁用；用户选择只在开发对照页取证，不把组件接入真实页面，因此不新增产品选择行为 | Figma `247:18`；用户本次答复「只在对照页取证，不新增真实页面功能」 |
| 2026-12-02 | 模板重排后输入框为空 | `AdminField` 的 `MobileTextInput` 直接受控于 `value` prop，不再读取只在挂载时初始化的 `useNativeState`；保留 `d8665ef` 的输入外观与页面布局，`admin-templates.spec.ts:62` 原断言通过 | `FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/admin-templates.spec.ts`，`1 passed` |
| 2026-12-02 | 管理员视觉证据全量时失败 | `admin-visual-evidence.spec.ts` 的 `createDashboardFixture` 和 `createReviewFixture` 自备组织、任务及复核数据，并在 `finally` 清理；前序模板测试通过后同进程重跑未复现串行状态依赖。该问题仍以本次全量机器门作最终确认 | 单独运行 `1 passed`；与 `admin-templates.spec.ts` 顺序运行 `2 passed` |
| 2026-12-02 | 首片盲评视觉差异 | 空态卡片向上对齐 Figma；首片日程行不显示帧外分隔线；品牌行分隔点删除两侧全角空格，让既有组件间距控制留白 | `.visual/step5/compare-today-{typical,all-done,empty,overdue,rework,loading,error}-{390,360}.png`；独立子 Agent 盲评：挡使用 0、难看 0 |

### T03b 交付记录

| 组件 | Figma 节点 | 代码文件和引用数 | 改动 | 390 并排图 | 真实页面图 | 提交 |
| --- | --- | --- | --- | --- | --- | --- |
| 选择器 | `251:22`；已选状态另取 `251:11`（组件集画布上与聚焦态重叠） | `admin-fields.tsx` 的 `AdminSelect`；4 个真实页面文件引用 | Expo Picker 保留为交互层；自绘收起层表现未选、已选、错误、禁用；系统展开界面不做并排比对 | `.visual/step5/compare-selector-{390,360}.png` | `.visual/step5/real-page-template-controls-390.png` | `5be933c` |
| 开关 | `255:14`；无聚焦帧 | `mobile-switch.tsx` 定义；`admin-fields.tsx` 的 `AdminToggle`；3 个真实页面文件引用（5 个调用点：模板、日程、门店日程） | 52×32 开关；开/关、禁用、聚焦；保留模板页原标签与 onChange 行为 | `.visual/step5/compare-switch-{390,360}.png` | `.visual/step5/real-page-template-controls-390.png` | `48b51b5` |
| 复选框 | `247:18` | `mobile-checkbox.tsx` 定义；0 个真实页面引用 | 20×20、4px 圆角、44px 行高；未选、已选、部分选中、禁用；只用于开发对照页 | `.visual/step5/compare-checkbox-{390,360}.png` | 无真实页面调用，用户选择只在对照页取证 | `a1f50dc` |

### T03b 取证修复记录

| 组件 | 现象 | 根因 | 处理与复验 |
| --- | --- | --- | --- |
| 按钮 | 第一次对照页加载报 `MobileButton is not defined`；随后一次误运行因缺少 `FW_SLOT` 被 Playwright 配置门拒绝 | 对照页新增组件但遗漏 import；第二次命令未注入槽位环境变量，未启动测试 | 补上 import；之后有效运行均显式设 `FW_SLOT=1`。最终运行 1 passed，390/360 的 `hScroll`、`cutText`、`overlap`、`thinHeading`、`fontNotLoaded`、`smallTouch`、`offPalette` 均为空 |
| 文字链接 | 第一次状态截图出现 React Native Web 红色错误条 `Received 'false' for a non-boolean attribute` | Lucide 图标收到不兼容的 `accessible={false}` 属性 | 删除该属性；同一用例显式设 `FW_SLOT=1` 复跑通过，重新截图后错误条消失，390/360 visual-check 全空 |
| 文字链接 | 登录截图取证步骤中 `getByLabel('密码')` 同时命中密码输入框和“忘记密码？”链接 | 给内联链接显式加 `aria-label` 会让测试按子串匹配到“密码” | 内联态不额外设置 `aria-label`，由可见文本产生现有名称；测试最终用例通过 |
| 返回行 | 登录后从 today 接口取首个任务，返回 0 项，无法进入任务详情截图 | 当前槽位 seed 日期没有当天任务 | 改为只读获取已有巡检记录并截取记录详情页；没有记录时进入既有 404 回退分支；未写数据库；最终用例通过 |
| 页面标题区 | 首轮视觉输出中 390 宽出现 `#1B1D1E` offPalette | 截图时 Expo Fast Refresh 的启动覆盖层短暂出现在根节点，代码组件颜色未超出调色板 | 同一用例使用 `FW_SLOT=1` 复跑，覆盖层消失；390/360 visual-check 的 offPalette 均为空 |
| 页面标题区 | 首轮视觉输出中 390 宽出现 `#1B1D1E` offPalette | 截图时 Expo Fast Refresh 的启动覆盖层短暂出现在根节点，代码组件颜色未超出调色板 | 同一用例使用 `FW_SLOT=1` 复跑，覆盖层消失；390/360 visual-check 的 offPalette 均为空 |
