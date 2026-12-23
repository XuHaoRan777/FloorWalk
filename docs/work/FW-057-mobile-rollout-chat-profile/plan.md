# Mobile 铺开（二）：沟通、通知与个人 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：无
- 阻塞：无
- 下一步：交给下游 FW-058；等收尾会话统一跑全量门与归档

Preflight：写入面 `apps/mobile/**`、`tests/mobile/**`；测试槽 `FW_SLOT=1`；只 `git add` 自己的文件，不用 -A、commit -a、stash。一个子 Agent 做一个任务，做完一页提交一次；截图取证一处最多三轮，不对就记一行跳过。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 巡检沟通；本批组件：聊天气泡 | `done` | 对应页面的 AC：截图 + visual-check 输出 |
| T02 | 通知；本批组件：无 | `done` | 对应页面的 AC：截图 + visual-check 输出 |
| T03 | 我的（店长）、我的（管理员）；本批组件：头像、确认弹窗 | `done` | 对应页面的 AC：截图 + visual-check 输出 |
| T04 | 修改密码；本批组件：无 | `done` | 对应页面的 AC：代码改完 + typecheck/lint 通过 |
| T05 | 单元收尾：typecheck / lint / 本端全量 E2E | `done` | AC-08：机器门一行证据 |

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 AC-01 | passed | `FW_SLOT=1 FW_CAPTURE_ROLLOUT=1 FW_SCREENSHOT_MODE=demo FW_CAPTURE_ROLLOUT_OUT=docs/work/FW-057-mobile-rollout-chat-profile/evidence pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/capture-rollout.spec.ts -g 巡检沟通`；`FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/chat.spec.ts tests/mobile/chat-url.spec.ts`；`FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/admin-review.spec.ts tests/mobile/notifications.spec.ts`；`pnpm --filter @apps/mobile typecheck`、`lint` | `docs/work/FW-057-mobile-rollout-chat-profile/evidence/compare-chat-{typical,send-failed}-{390,360}.png`、`evidence/chat-{typical,send-failed}-{390,360}.png`；`evidence/visual-check-chat.json` | `/chat/:id`，demo 2026-11-24 QH-001「下午冷柜巡检」，从拍照页「巡检沟通 · 3 条」入口行进入。典型＝3 条消息（陈晓宁 14:42/14:47 本人靠右浅主色底，许嘉诚 15:20 对方靠左白底，帧 432:681）；特有状态＝发送失败（拦截 POST，帧 432:861），错误横幅「网络连接失败，请检查网络后重试。」，草稿保留。看到：二级页顶栏（返回行在上、「巡检聊天」标题 20/25 文楷），页边 20，作者行在气泡外上方，消息间距 32，输入框独占一行 48 高，下一行图片钮 44×44＋「N/1000」＋「发送」。visual-check 四档 `hScroll=null`，`cutText`/`overlap`/`thinHeading`/`fontNotLoaded`/`smallTouch`/`offPalette` 全空（隐藏下层拍照页场景，记入 `hiddenScenes`）。`1 passed (1.6m)`；chat/chat-url `3 passed`、admin-review/notifications `10 passed`，断言未改；typecheck/lint 通过 |
| T01 AC-06 聊天气泡 | passed | `FW_SLOT=1 FW_COMPONENT_GALLERY=1 FW_COMPONENT_GALLERY_ALL_WIDTHS=1 FW_COMPONENT_GALLERY_OUT=docs/work/FW-057-mobile-rollout-chat-profile/evidence pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/component-gallery.spec.ts` | `docs/work/FW-057-mobile-rollout-chat-profile/evidence/compare-chat-bubble-{390,360}.png`；Figma 参照 `evidence/figma/chat-bubble.png`；`evidence/visual-check.json` | 对照页新增一节（`dev-chat-components.tsx`，248:27/248:376）：本人、对方（店长）、商家管理员、长消息、图片消息五个样张，均为代码实有状态；稿 248:21「发送中」/248:26「发送失败」气泡代码没有（见待定）。`1 passed (1.2m)`；两档 visual-check 全空，但只扫首屏（`texts=25`），本节在首屏以下，以上一行真实页结果为准 |
| T02 AC-02 | passed | `FW_SLOT=1 FW_CAPTURE_ROLLOUT=1 FW_SCREENSHOT_MODE=demo FW_CAPTURE_ROLLOUT_OUT=docs/work/FW-057-mobile-rollout-chat-profile/evidence pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/capture-rollout.spec.ts -g 通知两态`；`FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/notifications.spec.ts`；`pnpm --filter @apps/mobile typecheck`、`lint` | `docs/work/FW-057-mobile-rollout-chat-profile/evidence/compare-notifications-{typical,all-read}-{390,360}.png`、`evidence/notifications-{typical,all-read}-{390,360}.png`；`evidence/visual-check-notifications.json`；Figma 参照 `evidence/figma/notifications-{661-4622,663-4706}.png` | `/notifications`，demo 2026-11-24 QH-001 陈晓宁。典型＝2 条未读（「巡检有新消息」15:20、「巡检已判定」不合格 · 67 分 14:00）＋已读组（打回理由长文截 2 行），帧 661:4622；特有状态＝点「全部已读」（204）后全部已读，未读组消失、「全部已读」置灰，帧 663:4706。看到：一级 Tab 品牌行（门店·店长·日期）下 22（md）接「通知」标题 xl 文楷，「全部已读」为标题行右侧主色文字操作（44 触控）；分组标题 title lg，未读标题 SemiBold、已读 Regular，描述下 8、时间 sm。visual-check 四档 `hScroll=null`，`cutText`/`thinHeading`/`fontNotLoaded`/`smallTouch`/`offPalette` 全空；典型两档 `overlap「2」×「2」` 是底栏通知 Tab 角标双层文字（FW-053 起已知，不归本批），全读两档全空（隐藏下层 Tab 场景，记入 `hiddenScenes`）。`1 passed (1.7m)`；notifications `9 passed (1.5m)`（店长、管理员两侧），断言未改；typecheck/lint 通过 |
| T03 AC-03 | passed | `FW_SLOT=1 FW_CAPTURE_ROLLOUT=1 FW_SCREENSHOT_MODE=demo FW_CAPTURE_ROLLOUT_OUT=docs/work/FW-057-mobile-rollout-chat-profile/evidence pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/capture-rollout.spec.ts -g 我的两页`；`FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/profile.spec.ts tests/mobile/admin-visual-evidence.spec.ts`；`pnpm --filter @apps/mobile typecheck`、`lint` | `docs/work/FW-057-mobile-rollout-chat-profile/evidence/compare-profile-manager-{empty,typical}-{390,360}.png`、`evidence/profile-manager-{empty,typical}-{390,360}.png`；`evidence/visual-check-profile.json`；Figma 参照 `evidence/figma/profile-{763-747,740-532}.png` | `/profile`，demo 2026-11-24 QH-001 陈晓宁，浏览器时钟 15:20。特有状态＝头像空（帧 763:747，文字头像「陈」主色浅底圆 48）；典型＝上传演示头像后（帧 740:532，圆形裁切图片头像）。看到：一级 Tab 品牌行「梧桐路店 · 店长 陈晓宁 / 11月24日 周二」下 12 接「我的」标题 xl 文楷（同今日、记录、通知）；头卡圆角 10、内边距 16，昵称 14、角色胶囊 12；提示 11 居中；本月巡检、账号与门店两张卡圆角 20、内边距 16，分区标题图标盒 36 浅主色底，字段行 40 高、值右对齐；三条选项行 58 高、图标盒 40 浅灰底、行间 8。本月统计按脚本数据为 12/0/4（帧画 166/165/159，按 AC 以脚本为准不追）。visual-check 八档（4 态 × 390/360）`hScroll=null`，`cutText`/`thinHeading`/`fontNotLoaded`/`smallTouch`/`offPalette` 全空；每档只有 `overlap` 底栏通知 Tab 角标双层文字（店长「2」×「2」、管理员「5」×「5」，FW-053 起已知，不归本批）。`1 passed (1.6m)`；两 spec `6 passed (1.6m)`，断言未改；typecheck/lint 通过 |
| T03 AC-04 | passed | `FW_SLOT=1 FW_CAPTURE_ROLLOUT=1 FW_SCREENSHOT_MODE=demo FW_CAPTURE_ROLLOUT_OUT=docs/work/FW-057-mobile-rollout-chat-profile/evidence pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/capture-rollout.spec.ts -g 我的两页`（同上一行一次运行）；`FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/profile.spec.ts tests/mobile/admin-visual-evidence.spec.ts`（同上） | `docs/work/FW-057-mobile-rollout-chat-profile/evidence/compare-profile-admin-{typical,editing}-{390,360}.png`、`evidence/profile-admin-{typical,editing}-{390,360}.png`；`evidence/visual-check-profile.json`；Figma 参照 `evidence/figma/profile-{740-659,765-2252}.png` | `/admin/profile`，demo 许嘉诚（青禾便利）。典型＝已上传头像（帧 740:659）；特有状态＝编辑昵称中（点「修改资料」，帧 765:2252）：账号资料卡内昵称行换「昵称」标签＋输入框，「保存昵称」「取消编辑」两按钮等宽并排在卡片下方；四条选项行仍可用（帧里「修改资料」置灰，代码编辑中不禁用，见待定）。看到：品牌行「青禾便利」，日期位留空（740:659 该位给铃铛，铃铛归 FW-058，未加，`admin/_layout.tsx` 未动）；卡片、字段、选项行与店长页同一套组件和尺寸。只读态昵称改为字段行「昵称 / 许嘉诚」（可访问名仍「当前昵称」）。visual-check 八档（4 态 × 390/360）`hScroll=null`，`cutText`/`thinHeading`/`fontNotLoaded`/`smallTouch`/`offPalette` 全空；每档只有 `overlap` 底栏通知 Tab 角标双层文字（店长「2」×「2」、管理员「5」×「5」，FW-053 起已知，不归本批）。 |
| T03 AC-06 头像、确认弹窗 | passed | `FW_SLOT=1 FW_COMPONENT_GALLERY=1 FW_COMPONENT_GALLERY_ALL_WIDTHS=1 FW_COMPONENT_GALLERY_OUT=docs/work/FW-057-mobile-rollout-chat-profile/evidence pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/component-gallery.spec.ts`；`FW_SLOT=1 FW_CAPTURE_ROLLOUT=1 FW_SCREENSHOT_MODE=demo FW_CAPTURE_ROLLOUT_OUT=docs/work/FW-057-mobile-rollout-chat-profile/evidence pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/capture-rollout.spec.ts -g 我的两页`（原位确认那段）；`FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/admin-people.spec.ts tests/mobile/admin-templates.spec.ts` | `docs/work/FW-057-mobile-rollout-chat-profile/evidence/compare-{avatar,confirm-dialog}-{390,360}.png`、`evidence/gallery-{avatar,confirm-dialog}-{390,360}.png`、`evidence/compare-confirm-schedule-delete-{390,360}.png`；`evidence/visual-check.json`；Figma 参照 `evidence/figma/{avatar,confirm-dialog,confirm-709-3768}.png` | 对照页新增两节（`dev-profile-components.tsx`）。头像 249:30：空（文字）、已设置、上传中（半透明白层＋主色进度环）、加载失败（退回文字头像），× 48/32 各一份；真实页截图见上两行。确认弹窗 250:17：代码是原位确认 `ConfirmAction`（step4 第五批已认「按代码画内联确认」），移到 `mobile-confirm-action.tsx`，入口改危险色文字链接（裁决 #6），展开为说明＋「取消」「确认X」等宽并排；样张四份：入口、危险展开、普通展开（重新启用用主色，帧 290:783）、禁用。真实页取「我的」两页无确认可用（见决策），在日程方案页展开「早班延长巡检」删除确认截图（帧 709:3768，只展开不确认，不写库）。对照页 visual-check 两档全空（只扫首屏）；日程页两档只有角标 `overlap`。`1 passed (1.0m)`、`1 passed (1.6m)`；admin-people/admin-templates `2 passed (48.4s)`，「停用」「确认停用」「删除」「确认删除」等可访问名不变 |
| T04 AC-05 | passed | `pnpm --filter @apps/mobile typecheck`、`lint`；`FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/protocol.spec.ts tests/mobile/profile.spec.ts` | 无（不截图，用户在开发服看） | `/change-password`：去掉 `AuthBrand`，换二级页顶栏（`MobileBackRow`＋`MobilePageHeading`，写法同 `chat/[id]`）；字段标签 12 SemiBold、输入框 48、字段间 12、主按钮 Loading 态。typecheck/lint 通过；`8 passed (1.1m)`（强制改密、店长/管理员主动改密），断言未改 |
| T05 AC-08 | passed | `pnpm --filter @apps/mobile typecheck`、`pnpm --filter @apps/mobile lint`；`FW_SLOT=1 pnpm e2e:mobile`；单独重跑 `FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/admin-visual-evidence.spec.ts` | 无 | typecheck、lint 通过（`39ee206`）；全量 49 passed、1 failed、11 skipped（5.6m），失败的是已知偶发 FW-048 管理员今日页（`admin-visual-evidence.spec.ts:87` 等今日任务卡超时），单独重跑 1 passed（1.2m）；非跳过用例 50 条与基线一致，skipped 比基线多 6 条，是 FW-056 新加的 `capture-rollout.spec.ts` 取证用例（`FW_CAPTURE_ROLLOUT=1` 才跑） |

## 回修

| 日期 | 用户原话 | 状态 | 改动或去向 | 提交 |
| --- | --- | --- | --- | --- |

## 决策与偏差

- 2026-12-03 批准：线 M 第 2 个单元；方式 B；线尾不归档，收尾会话统一跑全量门与归档（spec「批准记录」）。
- 2026-12-03 上游复核（archive.md 第 5 步，FW-056 `verified` 于 `9121545`）：依赖路径都在；FW-056 交付可复用组件 `inspection-chat-entry.tsx`（巡检沟通入口行）、`mobile-list-card.tsx`、`mobile-score-badge.tsx`、`mobile-criteria-row.tsx`、照片卡，取证脚本 `tests/mobile/capture-rollout.spec.ts`（`FW_CAPTURE_ROLLOUT=1`）。拍照页、记录详情已不再内嵌聊天，进「巡检沟通」只经入口行到 `chat/[id]`，本单元 AC-01 的页面不变、入口变了，截图从入口行进入。不影响本单元 AC 的含义，无需改 spec。
- 2026-12-03 T01：本会话没有 Figma 远程 MCP 工具，参照改用本机导出 `.visual/step4/chat-*.png`（帧 432:681、432:861、432:737 等）与 `.visual/step3/compare/new-chat-bubble.png`，节点号按 `.visual/figma.md`；未写 Figma。
- 2026-12-03 T01 裁决 #3：`chat/[id]` 顶栏 `MobileTopBar` 换二级页顶栏 720:162（`MobileBackRow`＋标题，写法同拍照页、记录详情），可访问名「返回上级页面」不变。432:681 标题下「任务名 · 门店」摘要消息接口没有，不另取（`packages/shared` 硬线）。
- 2026-12-03 T01 聊天气泡：`ChatMessageRow` 加 `own`（`authorId === session.user.id`），本人靠右浅主色底、对方靠左白底，1 px 描边、圆角 10、内边距 12、宽上限 236；作者时间仍「11月24日 HH:mm」（`chat.spec.ts` 时区断言），帧只画 HH:mm。「加载更早」「重新加载聊天」改按内容宽左对齐（432:708）。审核详情内嵌 `ChatPanel` 的「巡检聊天」小标题不归本批，未改。
- 待定（2026-12-03）：稿标题「巡检沟通」，代码与 chat/notifications/records/mobile-inspection/demo-screenshots 断言都是「巡检聊天」，按不改可见文字保留，要不要改名请定。
- 待定（2026-12-03）：稿输入框上方有可见标签「聊天内容」、「选择图片」是文字按钮；代码输入框只有可访问名、图片是 44×44 图标钮，加可见文字属改业务文字，未做。
- 待定（2026-12-03）：稿消息列表里有「发送中」「· 失败」占位气泡（248:21/248:26，帧 432:830/432:861）；代码发送中只禁用「发送」、失败只出错误横幅并保留草稿，加占位气泡与失败重发属新增页面行为，请定。
- 2026-12-03 T02：同 T01 无 Figma 远程 MCP，参照用本机 `.visual/step4/manager-notif-sheet.png` 裁出帧 661:4622、663:4706（存 `evidence/figma/`），节点号按 `.visual/figma.md`；未写 Figma。
- 2026-12-03 T02 裁决 #3：店长「通知」是一级 Tab，`MobileTopBar` 换品牌行＋页标题（新文件 `notification-manager-header.tsx` 组合已有 `MobileBrandRow`、`MobilePageHeading`，门店/日期取 `TodayProvider` 已加载数据，不另发请求）。
- 2026-12-03 T02「全部已读」：共享 `NotificationBulkReadButton` 加 `appearance`（默认 `button`），店长用 `link`（主色文字、44 触控、可访问名与「处理中…」不变）；管理员仍次按钮，`notification-inbox-admin.tsx` 未动（裁决 #2 归 FW-058）。
- 2026-12-03 T02 首屏加载失败：空卡换 `MobileErrorState`（标题仍「暂时无法加载通知。」）＋次按钮「重试」；空态换 `MobileEmptyState`，文字不变。demo 的条数、时间、分数以脚本实际输出为准，和帧有出入不追。
- 2026-12-03 T03 首个子 Agent 因 API 402 中断，续做：它留下的 `mobile-avatar.tsx` 可用（保留），`profile-presentation.tsx` 头像接入保留、样式重做；未提交的半成品无其他残留。
- 2026-12-03 T03：同 T01/T02 无 Figma 远程 MCP，参照用本机 `.visual/step4/source/*.png`（740:532、740:659、763:747、765:2252、709:3768）与 `.visual/step3/compare/new-avatar.png`、`new-confirm-dialog.png`，拷进 `evidence/figma/`；尺寸按帧像素量；未写 Figma。
- 2026-12-03 T03 裁决 #3：两页一级页换品牌行＋「我的」标题（新文件 `profile-header.tsx` 组合 `MobileBrandRow`、`MobilePageHeading`，与今日、记录、通知同组件）；店长门店/日期取 `TodayProvider`，管理员不在 TodayProvider 内、`/me` 无时区，日期位留空（帧该位是铃铛）。管理员铃铛（裁决 #2）归 FW-058，未加。
- 2026-12-03 T03 确认弹窗：两页都没有确认操作，退出登录直接退出（step4 第六批「退出登录无确认弹窗」，用户已默认），所以本批真实页截图取日程方案页的原位确认。`ConfirmAction` 归本批组件，从 `admin/admin-ui.tsx` 移到 `mobile-confirm-action.tsx`（`admin-ui` 只留 re-export，五个调用页不改 import）；新增 `tone`（重新启用传 `primary`）与对照页用的 `previewConfirming`。入口从次按钮改危险文字链接、确认从上下两块改左右并排，可访问名与提示文字不变，影响 FW-059 的账号/门店/AI 标准/日程/门店日程五页外观，FW-059 照用不改。
- 2026-12-03 T03 头像上传中：`profile-screen.tsx` 新增 `avatarUploading` 状态，只在 `uploadAvatar` 期间为真，头像叠半透明白层＋进度环（249:30 上传态），不改文字与流程。
- 2026-12-03 T03 管理员只读态昵称：原为「昵称」小标签＋正文，改为与登录名同款的字段行（帧 740:659），文字与可访问名「当前昵称」不变；编辑态保存/取消按钮移到卡片下方（帧 765:2252）。
- 2026-12-03 T03 组件对照取证：`component-gallery.spec.ts` 逐节截图前先 `scrollIntoViewIfNeeded`，否则首屏以下分节截成空卡（确认弹窗后两份样张遇到）；只改取证方式，不改断言。
- 待定（2026-12-03）：帧 740:532 店长品牌行写「青禾便利」（商家名），代码与今日/记录/通知页一致为「门店 · 店长 姓名」（FW-053 已批的品牌行）；step4 第六批也记为跨批不一致。按已批组件保留，要不要统一请定。
- 待定（2026-12-03）：帧 765:2252 编辑昵称时「修改资料」行禁用、其他选项行可用；代码编辑中 `locked` 只在保存中/加载中为真，编辑本身不禁用任何行。改禁用规则属改行为，未做。
- 2026-12-03 T04 裁决 #3/#8：主动改密左上「返回」（可访问名「返回上级页面」，无历史时回今日）；`mustChangePassword` 强制改密不给返回，标题下加已批说明「首次登录需要先修改密码」（step4 第六批，用户已批，不记待定）。
- 2026-12-03 T04 错误态：三条校验/401 错误改挂对应字段（输入框红描边＋字段下红字，figma.md「表单状态规则」第 1 条），文字不变；其他接口错误仍用页级 `ErrorBanner`。首个子 Agent 未提交的半成品可用，保留后补检查与提交。
- 2026-12-03 T04 读屏：字段下红字原先不播报（横幅有 `accessibilityLiveRegion`），共享 `MobileTextInput` 的字段错误加 `accessibilityLiveRegion="polite"`（`39ee206`），文字与样式不变。
- 2026-12-03 用户验收：Mobile 铺开（FW-056～059）用户在开发服与 Expo Go 真机上看过，回修三轮（登录框图标与测试账号、开发环境 CORS 放行 localhost、原生颜色 hook 补齐 logo 等六个键）后，原话「没问题」；同句定 `active-units-max` 常设 6。
- 2026-12-03 最终审查：未做。本批开单时任务表漏了审查任务，收尾时补派两个独立子 Agent（Mobile、Web 各一）审全量差异，跑约 40 分钟未出结论被用户停下；用户原话「别读了，太耗时间和token了。A直接归档」，按此跳过审查归档。已有覆盖：两端全量 E2E 与基线一致、Mobile typecheck/lint、用户开发服与 Expo Go 真机验收。
