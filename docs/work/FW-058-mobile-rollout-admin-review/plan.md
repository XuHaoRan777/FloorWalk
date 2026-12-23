# Mobile 铺开（三）：管理员今日、审核与看板 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：无
- 阻塞：无
- 下一步：交给下游 FW-059；等收尾会话统一跑全量门与归档

Preflight：写入面 `apps/mobile/**`、`tests/mobile/**`；测试槽 `FW_SLOT=1`；只 `git add` 自己的文件，不用 -A、commit -a、stash。一个子 Agent 做一个任务，做完一页提交一次；截图取证一处最多三轮，不对就记一行跳过。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 审核、审核详情；本批组件：判定条、改判记录、审核项卡、分段切换 | `done` | 对应页面的 AC：代码改完 + typecheck/lint 通过 |
| T02 | 今日门店；本批组件：无 | `done` | 对应页面的 AC：代码改完 + typecheck/lint 通过 |
| T03 | 总部看板；本批组件：无 | `done` | 对应页面的 AC：代码改完 + typecheck/lint 通过 |
| T04 | 通知（管理员）；本批组件：无 | `done` | 对应页面的 AC：代码改完 + typecheck/lint 通过 |
| T05 | 单元收尾：typecheck / lint / 本端全量 E2E | `done` | 机器门一行证据 |

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 | passed | `pnpm --filter @apps/mobile typecheck`；`pnpm --filter @apps/mobile lint`；`FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts admin-review admin-today notifications` | `tests/mobile/admin-review.spec.ts` | AC-02、AC-03、AC-06。typecheck/lint 通过；3 个 spec 11/11 通过。截图取证类 spec（bottom-bar-evidence、admin-visual-evidence、demo-screenshots）按线 M 说明不跑 |
| T02 | passed | `pnpm --filter @apps/mobile typecheck`；`pnpm --filter @apps/mobile lint`；`FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts admin-today admin-visual-evidence`；`... notifications admin.spec -g 管理员` | `tests/mobile/admin-today.spec.ts` | AC-01。typecheck/lint 通过；admin-today、admin-visual-evidence 2/2 通过；铃铛挪位后管理员通知与登录 4 条用例 4/4 通过 |
| T03 | passed | `pnpm --filter @apps/mobile typecheck`；`pnpm --filter @apps/mobile lint`；`FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts admin-dashboard admin-today` | `tests/mobile/admin-dashboard.spec.ts` | AC-04。typecheck/lint 通过；admin-dashboard 2/2、admin-today 1/1 通过 |
| T04 | passed | `pnpm --filter @apps/mobile typecheck`；`pnpm --filter @apps/mobile lint`；`FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts notifications admin-today admin-review profile admin.spec admin-dashboard`；`... admin-people admin-schedules admin-templates` | `tests/mobile/notifications.spec.ts` | AC-05。typecheck/lint 通过；6 个 spec 20/20、经底栏「管理」进入的 3 个 spec 4/4 通过；FW_* 开关取证 spec（bottom-bar-evidence、admin-visual-evidence、component-gallery、demo-screenshots）不跑 |
| T05 AC-08 | passed | `pnpm --filter @apps/mobile typecheck`、`pnpm --filter @apps/mobile lint`；`FW_SLOT=1 pnpm e2e:mobile` | 无 | typecheck、lint 通过；全量 50 passed、11 skipped（4.0m），与基线一致（skipped 为 FW_* 开关才跑的取证用例，含 FW-056 新加 `capture-rollout.spec.ts` 6 条）；FW-048 偶发这次未出现 |

## 回修

| 日期 | 用户原话 | 状态 | 改动或去向 | 提交 |
| --- | --- | --- | --- | --- |

## 决策与偏差

- 2026-12-03 批准：线 M 第 3 个单元；方式 B；线尾不归档，收尾会话统一跑全量门与归档（spec「批准记录」）。
- 2026-12-03 T01：审核页改为品牌行＋「审核」标题（裁决 #3），任务卡用 `MobileListCard`，主标题任务名、模板名下一行（#4）；审核详情改二级页顶栏，可见标题取审核接口 `name`、退回模板名，heading 可访问名仍「审核详情」（#3/#7）；内嵌 ChatPanel 换 `InspectionChatEntry`（#1），`admin-review.spec.ts` 改为先点入口行进 `/chat/:id` 再断言聊天，含义不变；检查项标签未上传「待提交」、已上传未判「待审」（#5），可访问名称仍「当前判定待判定」。`AdminPage` 加可选 `header` 替换默认页头，不传时不变。
- 2026-12-03 T01 组件：判定条 `admin/review-decision-bar.tsx`、改判记录 `admin/review-change-record.tsx`、审核项卡 `admin/review-item.tsx`（照片两列照片卡）、分段切换 `mobile-segmented.tsx`。分段切换只建组件，本任务两页没有分段场景，看板「本周/本月」等在 T03 用。
- 2026-12-03 T01/T04：审核页品牌行日期位留空（同管理员「我的」，`/me` 不带时区）；右侧铃铛按裁决 #2 已在 T04 挂上。
- 2026-12-03 T02：今日门店改为品牌行（日期取接口 `date`，同店长格式）＋「今日门店」标题（#3），原页头的通知铃铛挪进品牌行尾部插槽（`admin/admin-notification-bell.tsx`，可访问名与 `admin-notifications` 不变，未改底栏）；门店卡拆到 `admin/admin-today-site-card.tsx`，去掉无数据的照片占位块，加等宽分段进度条，任务行主行任务名、模板名下一行（#4），停用改为独立「已停用」标签；待处理卡用 `MobileListCard`。testID 全部保留，`formatAdminTodayDate` 已无引用删除。AdminPage 的 `homeHeader` 分支已无调用方，留给 T04 处理铃铛时一并清理。
- 待定（2026-12-03）：今日门店页无「待提交/待审」检查项级状态（接口只到任务级），裁决 #5 本页不适用；门店卡店长名仍只来自审核队列 `uploadedByName`，未开始任务无店长，补全需加取 `/admin/sites`，不做。
- 2026-12-03 T03：看板是 `admin/_layout.tsx` 里隐藏的 `dashboard` Tab、从今日页入口推入，按二级页处理（#3）：去掉品牌行页头，改 `MobileBackRow`＋「总部看板」标题，统计区间作摘要行；返回有历史回退、无则回今日。周期与维度两组选择钮换 `MobileSegmented`（段名、button 角色与组可访问名不变）；汇总卡同今日门店汇总（逾期有数危险色，口径说明在卡内分隔线下）；门店、店长卡换 `MobileListCard`，停用从编码行尾文字改为独立「已停用」标签；趋势卡去阴影同列表卡、日期行加分隔线。testID 全部保留，底栏与铃铛未动。
- 待定（2026-12-03）：看板平均分线青绿 `#058D84`（裁决 #8 / `.visual/figma.md` 折线图组件）未改，图例文字写着「平均分 · 灰色」，改色要连带改可见文字；且该色在 Mobile token 里只作 Logo 圆点 `logoDot`。
- 2026-12-03 T04：裁决 #2 落地。`admin/_layout.tsx` 底栏只剩今日/审核/管理/我的四 Tab（「今日」可访问名仍「今日视图」），`notifications` 改成同 `dashboard` 的隐藏 Tab，路由 `/admin/notifications` 不变；`AdminNotificationBell`（testID `admin-notifications`，未读数取 `NotificationProvider`，`NotificationTabIcon` 角标超 99 显示 99+）挂到今日、审核、我的三页 `MobileBrandRow` 尾部和管理页自写品牌行尾部（管理页其余样式不动，归 FW-059）。`AdminPage` 的 `homeHeader` 分支与无调用的 route 纯标题分支删除。
- 2026-12-03 T04 通知页：管理员版改二级页顶栏（`MobileBackRow`＋「通知」标题行，无品牌行，同总部看板），「全部已读」用 `NotificationBulkReadButton appearance="link"`，分组标题、通知行与列表间距直接复用店长页的行渲染与 `notification-inbox-screen.styles`；空态 `MobileEmptyState`（文字「暂无待处理通知」不变），列表为空的错误态改 `MobileErrorState`＋重试（原来只有重试按钮，标题取接口错误文案，未新增文字）。`NotificationInboxScreen` 去掉无调用方传值的 `showBack`，返回行常显（有历史回退、无则回今日）。
- 2026-12-03 T04 测试：`admin.spec.ts` 底栏数量 5→4，原断言「通知」Tab 可见改为断言铃铛 `admin-notifications` 可见；`notifications.spec.ts` 管理员逾期用例原断言底栏「通知」Tab 存在，改为进入审核页后断言铃铛按钮「通知」（已清零无未读后缀）可见，含义均为「通知入口在且未读已清零」。其余管理员通知用例本就点 `admin-notifications`，未改。
- 2026-12-03 T04 复核：管理员通知页「列表为空且加载失败」由只显示「重试」改为 `MobileErrorState`（标题用接口错误文案）＋「重试」，与 FW-057 店长通知页同一写法，未新写文字，保留。
- 2026-12-03 用户验收：Mobile 铺开（FW-056～059）用户在开发服与 Expo Go 真机上看过，回修三轮（登录框图标与测试账号、开发环境 CORS 放行 localhost、原生颜色 hook 补齐 logo 等六个键）后，原话「没问题」；同句定 `active-units-max` 常设 6。
- 2026-12-03 最终审查：未做。本批开单时任务表漏了审查任务，收尾时补派两个独立子 Agent（Mobile、Web 各一）审全量差异，跑约 40 分钟未出结论被用户停下；用户原话「别读了，太耗时间和token了。A直接归档」，按此跳过审查归档。已有覆盖：两端全量 E2E 与基线一致、Mobile typecheck/lint、用户开发服与 Expo Go 真机验收。
