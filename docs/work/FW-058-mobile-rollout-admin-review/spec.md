# Mobile 铺开（三）：管理员今日、审核与看板

> ID：`FW-058`
>
> 状态：`approved`

## 目标

Mobile 端「今日门店、审核、审核详情、总部看板、通知（管理员）」5 页照首片定下的方向改样式（tool/visual.md 步骤三「铺开」）；本批第一次用到的组件 判定条、改判记录、审核项卡、分段切换 一并改好。每页有典型一天和特有状态的截图证据。

## 非目标

- 不做本批以外的页面，不碰另一端（Web）的文件。
- 不改样式变量（`packages/tokens/**`、`apps/web/src/styles/web-tokens.css`）；不改不归本批的共享组件。
- 不改接口、契约、schema、认证与权限语义，不改测试断言的含义。
- 不跑全量 `python scripts/gate.py`，不归档（收尾会话统一做）。

## 验收标准

- AC-01（`用户要求`）：「今日门店」照 `docs/context/mobile-design.md` 改成新方向，和已改好的页面同一套版式、间距、字重、颜色。不出截图、不跑 visual-check，由用户在开发服上看效果。
- AC-02（`用户要求`）：「审核」照 `docs/context/mobile-design.md` 改成新方向，和已改好的页面同一套版式、间距、字重、颜色。不出截图、不跑 visual-check，由用户在开发服上看效果。
- AC-03（`用户要求`）：「审核详情」照 `docs/context/mobile-design.md` 改成新方向，和已改好的页面同一套版式、间距、字重、颜色。不出截图、不跑 visual-check，由用户在开发服上看效果。
- AC-04（`用户要求`）：「总部看板」照 `docs/context/mobile-design.md` 改成新方向，和已改好的页面同一套版式、间距、字重、颜色。不出截图、不跑 visual-check，由用户在开发服上看效果。
- AC-05（`用户要求`）：「通知（管理员）」照 `docs/context/mobile-design.md` 改成新方向，和已改好的页面同一套版式、间距、字重、颜色。不出截图、不跑 visual-check，由用户在开发服上看效果。
- AC-06（`用户要求`）：本批归属组件 判定条、改判记录、审核项卡、分段切换 照 `docs/context/mobile-design.md` 改好；不加对照页条目、不出截图。其余共享组件和变量只用不改。
- AC-07（`用户要求`）：不改可见文字、可访问名称和信息量，不改接口、契约和测试断言的含义；要改产品的（去掉或新增操作、改业务文字、增删页面）不做，记进 plan「决策与偏差」的待定行，继续做别的页，收尾时一起交用户定。
- AC-08（`用户要求`）：单元结束跑一次 `pnpm --filter @apps/mobile typecheck` 和 `lint`，再跑一次本端全量 E2E（`pnpm e2e:mobile`，`FW_SLOT=1`），与开单前基线一致，不删用例。

## 验收方式

`A 用户验收`

2026-12-03 用户原话「太慢了，我受不了了。直接进行代码实施，我来验证效果」：取证改为用户在开发服上直接看，单元内不出截图、不拼图、不盲评。

## 结构与契约

- 无 schema、对外接口、共享契约、配置键变化；写入面 `apps/mobile/**`、`tests/mobile/**` → AC-01～AC-05

## 涉及的当前事实

- [`specs/mobile-inspector.md`](../../specs/mobile-inspector.md)：本批页面（今日门店、审核、审核详情、总部看板、通知（管理员））的视觉描述，有和规格不一致的按规格改
- [`specs/mobile-admin.md`](../../specs/mobile-admin.md)：本批页面（今日门店、审核、审核详情、总部看板、通知（管理员））的视觉描述，有和规格不一致的按规格改

## 依赖

- FW-053：`apps/mobile/app/dev-components.tsx`
- FW-053：`packages/tokens/tokens.css`
- FW-052：`tests/mobile/demo-day-script.ts`
- FW-057

## 批准记录

- 批准依据：用户原话「那就直接开单元吧，你来编排并行 + 串行开发」「你来编文档吧；除了最终验收，过程中都是B模式，还要我来回传话干嘛？」（2026-12-03，同批 FW-056～062 两条线 M/W）
- 批准时间：`2026-12-03`
- 特殊授权：线内本地提交不推送；`scripts/workflow.conf` 的 active-units-max 临时 3→7，收尾后改回 3；线尾不归档：两条线都 verified 后由收尾会话跑一次全量 `python scripts/gate.py`、出两端全部页面拼图交用户验收一次、统一归档推送；本批归属组件可改（visual.md 步骤三「共享组件只用不改」的例外，一个组件只归一个单元）
- 归档产物：无
- 接力探针（2026-12-03）：commit-msg 钩子样例提交信息通过；执行器为 Claude Code 线会话，线内每个任务派一个子 Agent 接着做，不需要用户开会话；在主目录开，`validate_docs.py --env-keys` 0 个缺失
