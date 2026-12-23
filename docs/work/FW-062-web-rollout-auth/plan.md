# Web 铺开（三）：登录与账号入口 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：无（T01～T05 全部 done）
- 阻塞：无
- 下一步：已交付首页/登录、注册商家、找回管理员密码、修改密码四页与共用认证外壳的新样式（`8c1a45d`～`daafb8b`），由用户在开发服上看效果。本线结束；不归档，等收尾会话统一归档、推送

Preflight：写入面 `apps/web/**`、`tests/web/**`、`tests/demo/web-screenshots.spec.ts`；测试槽 `FW_SLOT=2`；只 `git add` 自己的文件，不用 -A、commit -a、stash。一个子 Agent 做一个任务，做完一页提交一次；截图取证一处最多三轮，不对就记一行跳过。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 首页 / 登录；本批组件：无 | `done` | 对应页面的 AC：代码改完 + typecheck/lint 通过 |
| T02 | 注册商家；本批组件：无 | `done` | 对应页面的 AC：代码改完 + typecheck/lint 通过 |
| T03 | 找回管理员密码；本批组件：无 | `done` | 对应页面的 AC：代码改完 + typecheck/lint 通过 |
| T04 | 修改密码（强制改密）；本批组件：无 | `done` | 对应页面的 AC：代码改完 + typecheck/lint 通过 |
| T05 | 单元收尾：typecheck / lint / 本端全量 E2E | `done` | AC-06：三个命令各一行证据 |

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 | `passed` | `pnpm --filter @apps/web typecheck`；`pnpm --filter @apps/web lint`；`FW_SLOT=2 pnpm exec playwright test --config=playwright.web.config.ts tests/web/ui-foundation.spec.ts` | `apps/web/src/components/layout/auth-frame.tsx`、`apps/web/src/components/layout/auth-hero.tsx`、`apps/web/src/pages/home.tsx`、`apps/web/src/styles/console.css` | AuthFrame 根节点加 `.fw-web-next`；认证外壳、H5 主视觉（品牌蓝平面）、表单卡（细描边无阴影）、`fw-auth-*` 字段与链接行改引用 `--fw-web-*`；登录错误改用 ErrorBanner。typecheck、lint 通过；ui-foundation 登录页键盘焦点审计通过，`:88` 仍在 `:135`「退出登录」超时，与基线同因，`:154` 跳过。提交 `8c1a45d` |
| T02 | `passed` | `pnpm --filter @apps/web typecheck`；`pnpm --filter @apps/web lint`；`FW_SLOT=2 pnpm exec playwright test --config=playwright.web.config.ts tests/web/orgs.spec.ts` | `apps/web/src/pages/register.tsx` | 字段改 `fw-auth-field` + `fw-input`，验证码行 `fw-auth-code-row`，按钮大号高度，提示改 `fw-auth-note`。2 条通过；`:130` 仍在 `:156`「退出登录」超时，与基线同因（注册部分在其前已走完）。提交 `682eb18` |
| T03 | `passed` | `pnpm --filter @apps/web typecheck`；`pnpm --filter @apps/web lint`；`FW_SLOT=2 pnpm exec playwright test --config=playwright.web.config.ts tests/web/fw040-responsive.spec.ts` | `apps/web/src/pages/forgot-password.tsx` | 三步表单改 `fw-auth-form` / `fw-auth-field` / `fw-input`，完成步改共用 `fw-notice` 绿底横幅。fw040-responsive 4 条通过（四个认证页 1440/1024/768 无横滚、heading 断言成立）。提交 `6cecaa6` |
| T04 | `passed` | `pnpm --filter @apps/web typecheck`；`pnpm --filter @apps/web lint`；`FW_SLOT=2 pnpm exec playwright test --config=playwright.web.config.ts tests/web/protocol.spec.ts` | `apps/web/src/pages/change-password.tsx` | 字段改 `fw-auth-field` + `fw-input`，错误改 ErrorBanner，主按钮大号并带保存中图标；未加返回链接。protocol 3 条通过。提交 `daafb8b` |
| T05 AC-06 机器门 | `passed` | `pnpm --filter @apps/web typecheck` / `pnpm --filter @apps/web lint` / `FW_SLOT=2 pnpm exec playwright test --config=playwright.web.config.ts` | `.run/fw062-closeout-web.log` | typecheck、lint 无报错。全量 47 项：43 passed、3 failed、1 skipped，7.9 分钟，与开单前基线一致；失败仍是 `orgs.spec.ts:130`、`ui-foundation.spec.ts:88`、`users.spec.ts:10` 三项既有失败，无新增，未删用例。在最后一次代码改动 `daafb8b` 之后跑。 |

## 回修

| 日期 | 用户原话 | 状态 | 改动或去向 | 提交 |
| --- | --- | --- | --- | --- |

## 决策与偏差

- 2026-12-03 批准：线 W 第 3 个单元；方式 B；线尾不归档，收尾会话统一跑全量门与归档（spec「批准记录」）。
- 2026-12-03 改规则：用户原话「太慢了，我受不了了。直接进行代码实施，我来验证效果」，spec 的 AC 已改。本单元不出截图、不跑 visual-check、不拼图、不盲评；每页改完跑 typecheck、lint，单元结束跑一次本端全量 E2E。
- 2026-12-03 上游复核（FW-061 verified）：「依赖」路径都在；FW-061 在 `console.css` 建了 `fw-config*` 表单卡片、`fw-config-split/list/editor/actions` 列表编辑区与吸附操作栏，按钮规则是每屏一个实心主按钮（页头「新建…」用描边），本单元认证页的表单字段、主按钮、错误与成功提示沿用这套写法。上游没改接口、字段、可见文字与断言，本单元 AC 不受影响。
- 2026-12-03 T01 新变量层挂法：认证外壳根节点 `.fw-login` 同时挂 `.fw-web-next`（与 FW-054 控制台根、对照页同一作用域），不需要改 `web-tokens.css`；四页的样式规则全部写在 `console.css` 的认证段，只引用 `--fw-web-*`。主视觉 SVG 内的 `--fw-card` 改引用 `--fw-web-surface`（作用域内同值）。
- 2026-12-03 T01 主视觉背景由旧的品牌蓝渐变改为 `--fw-web-primary` 纯色平面，对齐 design.md「H5 蓝底平面」；巡检单卡去掉毛玻璃，用 `--fw-web-shadow-card`。
- 2026-12-03 用户验收：用户在开发服上看了 Web 铺开 16 页（FW-060～062），原话「我看了，没问题」。归档与全量 `python scripts/gate.py` 等线 M（FW-058、FW-059）完成后统一做：线 M 仍在同一工作树改 `apps/mobile/**` 并占用 `FW_SLOT=1`，现在跑全量门会撞槽、取到未提交的改动。
- 2026-12-03 最终审查：未做。本批开单时任务表漏了审查任务，收尾时补派两个独立子 Agent（Mobile、Web 各一）审全量差异，跑约 40 分钟未出结论被用户停下；用户原话「别读了，太耗时间和token了。A直接归档」，按此跳过审查归档。已有覆盖：两端全量 E2E 与基线一致、Mobile typecheck/lint、用户开发服与 Expo Go 真机验收。
