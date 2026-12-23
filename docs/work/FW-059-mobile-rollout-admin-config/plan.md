# Mobile 铺开（四）：管理配置与入口 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：无
- 阻塞：无
- 下一步：线 M 结束；等收尾会话统一跑全量门、归档与推送

Preflight：写入面 `apps/mobile/**`、`tests/mobile/**`；测试槽 `FW_SLOT=1`；只 `git add` 自己的文件，不用 -A、commit -a、stash。一个子 Agent 做一个任务，做完一页提交一次；截图取证一处最多三轮，不对就记一行跳过。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 管理、店长账号、门店目录；本批组件：底部弹层 | `done` | 对应页面的 AC：代码改完 + typecheck/lint 通过 |
| T02 | 巡检模板、AI 审核标准；本批组件：无 | `done` | 对应页面的 AC：代码改完 + typecheck/lint 通过 |
| T03 | 每日巡检时窗、门店日程；本批组件：无 | `done` | 对应页面的 AC：代码改完 + typecheck/lint 通过 |
| T04 | 登录、找回密码（只对齐，FW-045 起已改过一轮）；本批组件：无 | `done` | 对应页面的 AC：代码改完 + typecheck/lint 通过 |
| T05 | 单元收尾：typecheck / lint / 本端全量 E2E | `done` | 机器门一行证据 |

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 | `pass` | `pnpm --filter @apps/mobile typecheck`；`pnpm --filter @apps/mobile lint`；`FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/admin-people.spec.ts tests/mobile/admin.spec.ts tests/mobile/admin-templates.spec.ts tests/mobile/admin-schedules.spec.ts` | 无（不截图） | typecheck、lint 无报错；E2E 6/6 通过（共用顶栏影响的模板、AI 标准、排班页一并跑） |
| T02 | `pass` | `pnpm --filter @apps/mobile typecheck`；`pnpm --filter @apps/mobile lint`；`FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/admin-templates.spec.ts tests/mobile/admin.spec.ts` | 无（不截图） | typecheck、lint 无报错；E2E 3/3 通过（AI 标准相关用例只有 admin-templates 一个，demo-screenshots 属截图取证未跑） |
| T03 | `pass` | `pnpm --filter @apps/mobile typecheck`；`pnpm --filter @apps/mobile lint`；`FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/admin-schedules.spec.ts tests/mobile/admin.spec.ts` | 无（不截图） | typecheck、lint 无报错；E2E 4/4 通过（门店日程用例在 admin-schedules 里；demo-screenshots 属截图取证未跑） |
| T04 | `pass` | `pnpm --filter @apps/mobile typecheck`；`pnpm --filter @apps/mobile lint`；`FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/password-recovery.spec.ts tests/mobile/protocol.spec.ts tests/mobile/mobile-inspection.spec.ts` | 无（不截图） | typecheck、lint 无报错；E2E 15/15 通过（password-recovery 1、protocol 3、mobile-inspection 11，后者含登录、错误密码、网络错误） |
| T05 | `pass` | `pnpm --filter @apps/mobile typecheck`；`pnpm --filter @apps/mobile lint`；`FW_SLOT=1 pnpm e2e:mobile` | 无 | typecheck、lint 通过；全量 50 passed、11 skipped（4.9m），与基线一致（skipped 为 FW_* 开关才跑的取证用例，含 FW-056 新加 `capture-rollout.spec.ts` 6 条）；FW-048 偶发未出现 |

## 回修

| 日期 | 用户原话 | 状态 | 改动或去向 | 提交 |
| --- | --- | --- | --- | --- |
| 2026-12-03 | 图标还是没有 | `做了` | 根因：`use-tab-colors.native.ts` 没跟 `b913d4c`（FW-053）同步，原生端缺 `mobileLogoMarkStroke`、`mobileLogoDot`、`mobilePrimary`、`mobilePrimaryText`、`mobilePrimarySoft`、`mobileTabTextSize` 六个字段，BrandMark 的描边和填充是 undefined，Expo Go 上不画；Web 走 `.web.ts` 有这些字段所以正常。补齐六个字段。验证：mobile typecheck、lint；`protocol.spec.ts` 3 passed；Android 模拟器（Expo Go，SDK 58）登录页和今日页品牌行 logo 显示，输入框图标显示 | 本行所在提交 |
| 2026-12-03 | 网页端3020能显示图标。手机上的expo go上不行。网页端不能登录进去 | `做了` | 输入框图标改为行容器画外框、图标与 TextInput 并排（原先绝对定位叠在 TextInput 上，Android 上可能被盖住）；开发环境（未设 FW_SLOT）CORS 额外放行 `localhost`/`127.0.0.1` 的 3019、3020（Expo 终端给的 Web 地址是 localhost，原先只放行局域网 IP 与 127.0.0.1，localhost 预检 403）。验证：mobile typecheck、lint；`cors-config.test.ts` 3 passed；`protocol.spec.ts` 3 passed；curl 预检 localhost 原 403、LAN 与 127.0.0.1 为 204；Expo Go 真机图标待用户看 | 本行所在提交 |
| 2026-12-03 | 登录页没有图标显示，没有测试账号自动填充，你直接改了我来测 | `做了` | `MobileTextInput` 加可选左侧图标（读屏隐藏），登录名、密码两框用 lucide `UserRound`、`LockKeyhole`；开发包（`__DEV__`）预填店长种子账号，表单下方加「店长 / 管理员」两个测试账号按钮，生产包不显示也不预填（FW-049 删掉预填前只填店长）。验证：mobile typecheck、lint 通过；`FW_SLOT=1 … protocol.spec.ts` 3 passed；开发服上点「管理员」登录进入 `/admin/today` | 本行所在提交 |

## 决策与偏差

- 2026-12-03 批准：线 M 第 4 个单元；方式 B；线尾不归档，收尾会话统一跑全量门与归档（spec「批准记录」）。
- 2026-12-03 T01：新增 `MobileBottomSheet`（252:26，45% 遮罩、提交中不可关、错误挂弹层内），账号、门店的新建/编辑/重置密码表单从原地替换列表改为底部弹层；列表改 `MobileListCard`＋独立状态标签，行操作用 `AdminCardAction`，停用仍走 `ConfirmAction`。
- 2026-12-03 T01：共用 `AdminRouteHeader` 去掉品牌标和小标签，改为返回行＋`MobilePageHeading`（裁决 #3），模板、AI 标准、排班、门店日程一并生效；管理首页保留品牌行＋通知铃。
- 待定（2026-12-03）：Figma 店长账号/门店目录把行操作收进「更多」底部弹层菜单，会改测试路径（先点更多），未做，仍为卡内文字操作＋原位确认。
- 2026-12-03 T02：AI 标准列表改 `MobileListCard`＋卡底「编辑」文字操作、「删除」原位确认，新建/编辑表单进底部弹层；模板列表改 `MobileListCard`（整卡可点，右侧「编辑」），空态用 `MobileEmptyState`。
- 2026-12-03 T02：模板编辑仍为整页表单＋固定底栏（specs 规定），分「审核设置」「检查项」两段卡片；上移/下移改 `AdminCardAction`，「移除检查项」用新增的 `AdminCardAction tone="danger"`（原为无确认的直接移除，不加确认以免改测试路径）；`Draft` 类型移入 `templates-screen.types.ts` 以过 max-lines。
- 待定（2026-12-03）：「移除检查项」按裁决 #6 应为原位确认，但现有流程和 admin-templates 用例是点一下直接移除，加确认会改测试路径，未做。
- 2026-12-03 T03：时窗方案列表改 `MobileListCard`＋卡底「编辑」文字操作、「删除方案」原位确认；方案编辑仍为整页表单，「取消编辑」「保存/创建方案」移到固定底栏（同模板编辑），每条任务一张卡片，开始/结束时刻并排，「移除…任务 N」改 `AdminCardAction tone="danger"`（照旧无确认）；星期仍用选择器。
- 2026-12-03 T03：门店日程两段批量设置改区块标题＋卡片，门店改 `MobileListCard`（选中转选中态、停用用独立标签），跳过区间为卡内分隔子行；`AdminDateTimeField` 原生端改成输入框外观（48 高、右侧时钟/日历图标），Web 端照旧文本输入，可访问名不变。
- 待定（2026-12-03）：「移除周X任务 N」按裁决 #6 应为原位确认，加确认会改 admin-schedules 用例的点击路径，未做（同 T02 移除检查项）。
- 2026-12-03 T04：新增 `auth-form.tsx`（`AuthLayout`、`AuthField`），登录、找回密码改用它：安全区＋页边 20、标题走 `MobileText` title 角色、说明 14 次级色；字段写法同修改密码页（标签 12 SemiBold、标签与输入框 8、字段间 12、输入框 48 高），主按钮上距 20、改用 `loading` 加载态（转圈＋busy）；找回密码第一步的本地校验提示（店长登录名、非邮箱）改挂输入框下（红描边＋播报），接口错误仍用页级横幅；文字、步骤、testID、可访问名不变。
- 2026-12-03 T04：登录 401「登录名或密码错误。」不区分哪个字段，照旧页级横幅；登录页无本地校验，已一致。
- 2026-12-03 用户验收：Mobile 铺开（FW-056～059）用户在开发服与 Expo Go 真机上看过，回修三轮（登录框图标与测试账号、开发环境 CORS 放行 localhost、原生颜色 hook 补齐 logo 等六个键）后，原话「没问题」；同句定 `active-units-max` 常设 6。
- 2026-12-03 最终审查：未做。本批开单时任务表漏了审查任务，收尾时补派两个独立子 Agent（Mobile、Web 各一）审全量差异，跑约 40 分钟未出结论被用户停下；用户原话「别读了，太耗时间和token了。A直接归档」，按此跳过审查归档。已有覆盖：两端全量 E2E 与基线一致、Mobile typecheck/lint、用户开发服与 Expo Go 真机验收。
