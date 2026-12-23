# Web 视觉步骤五（一）：样式变量层与组件对照页 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：无
- 阻塞：无
- 下一步：无，归档已完成。

Preflight：写入面＝`apps/web/**`、`tests/web/**`（例外已批：`tests/demo/web-screenshots.spec.ts`；`scripts/e2e-gates.mjs` 仅 P9 条件触发时改失败身份行）。不碰 `packages/tokens`、`apps/mobile`、`scripts/dev/figma-tokens.mjs`。FW-052 已于 2026-12-01 归档（a940a2e），其改动已提交，工作树无其残留。开发服务器经 `node scripts/dev/proc.mjs start web --local`（3019）/槽位起停；对照页截图用槽位 Web。开工前 `git status --short` 确认工作树只有本单元改动。

技能核对（用户要求记进 plan）：`C:\Users\29019\.agents\skills\oil-ui-pro\SKILL.md`，`metadata.version = 0.34.10`（与要求一致）。已读参考（绝对路径均在 `C:\Users\29019\.agents\skills\oil-ui-pro` 下）：`references/implementation.md`（对照表先行、外观以原型为准、外壳以项目为准）、`references/component.md`（状态列全、工作区组件替代流程）、`references/interaction-and-state.md`（动作层级、按范围表达状态、键盘与焦点底线）、`references/existing-project.md`「从源头修改」（修共享不覆盖实例、变体稳定含义、先查使用位置、接管后删旧的、收敛视觉值）、`references/direction-workspace.md`（工作区骨架、设计变量角色表、自查与评审）、`references/workspace-data.md`（列职责、视图保留上下文、连续处理闭环）、`references/workspace-interaction.md`（连续处理序列、焦点与上下文表、动效安静）、`references/visual-review.md`（盲评派发协议：评审者读 reviewer-manual，主 Agent 不读；不给源代码与辩护）。Figma 官方远程 MCP 已连（`get_variable_defs`/`get_metadata` 实时取证完成）；figma-use 技能已加载（`C:\Users\29019\.codex\plugins\cache\openai-api-curated\figma\981b02c0\skills\figma-use\SKILL.md`）；未用 figma-console-mcp。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | Web 语义变量层 + 字体资源 + 桌面密度层；对照页骨架与色板/字体/密度样张区（页内静态） | `done` | AC-01/02/03：对照页样张区截图 + 浏览器算出的变量值 |
| T02 | 骨架与通用状态组件（C01～C13，C12 不启用）新皮肤/新建；对照页摆每个状态 | `done` | AC-04/05：对照页分区截图 + 状态表对照 |
| T03 | 首片专用组件（C16/C22/C38/C40/C42/C43/C44/C45/C24 + 队列分段）；对照页摆每个状态 | `done` | AC-04/05：对照页分区截图 |
| T04 | 对照页整页证据：1440/1024 截图 + visual-check ×2 + tests/web 相关用例一次 + 盲评子 Agent + Claude 审图 | `done` | AC-05/06/07/08/09/10：截图、visual-check 原样输出、用例结果、盲评报告 |
| T05 | 最终代码审查 | `done` | 全量 `python scripts/gate.py` 一次 + 独立审查（docs/howto/final-review.md） |

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 | passed | `$env:FW_SLOT=2; pnpm exec playwright test --config=playwright.demo.config.ts web-screenshots --grep 基础层` | `docs/work/FW-054-web-style-components/evidence/web-tokens.json` | AC-01。起 13:42 止 14:02（Asia/Shanghai）。浏览器算出：primary rgb(22,119,255)、canvas rgb(255,255,255)、ink rgb(31,31,31)、muted rgb(89,89,89)、line rgb(240,240,240)、line-strong rgb(217,217,217)、hover rgb(245,245,245)、selected rgb(230,244,255)、selected-text rgb(9,88,217)、disabled-text rgb(140,140,140)；品牌 brand-stroke rgb(54,93,232)、brand-dot rgb(5,141,132) 经 `--fw-primary`/`--fw-accent` 别名保留。18 条锁定值断言全绿 |
| T01 | passed | 同上 | `docs/work/FW-054-web-style-components/evidence/foundations-density-1440.png` | AC-02。截图见「桌面密度」区：控件 32/24/40、圆角 6/8/4、行最小高 54、正文 14、字号 11/12/14/16/20/24/30、间距 4/8/12/16/20/24/32/40 与 6px 档，全部为变量实测值 |
| T01 | passed | 同上 | `docs/work/FW-054-web-style-components/evidence/foundations-type-1440.png` | AC-03。截图见「字体」区文楷标题三档与 Regular 大数字。canvas 像素指纹：文楷 Medium 992748331、文楷 Regular 136453710、微软雅黑 1624169845 三值互不相同；Plex Sans 1360891261 ≠ 等宽 1845607835；`document.fonts` 里 WenKai 400/500 与 Plex Sans 400/500 均 loaded |
| T01 | passed | `pnpm --filter @apps/web typecheck`；`pnpm --filter @apps/web lint` | — | 任务级机器门（AC-08 允许直接跑，未登记为 gate）：两条均退出 0，无输出 |
| T02 | passed | `$env:FW_SLOT=2; pnpm exec playwright test --config=playwright.demo.config.ts web-screenshots` | `docs/work/FW-054-web-style-components/evidence/components-shell-1440.png`、`components-states-1440.png`、`confirm-danger-1440.png`、`confirm-input-1440.png`、`confirm-busy-1440.png` | AC-04。起 14:02 止 14:29（Asia/Shanghai）。截图见侧栏菜单项四态（默认/悬停/当前/当前+悬停/焦点）、账户菜单三态、顶栏、页头单排、空/加载/骨架/出错三型/确认三型/提交反馈/输入五态/状态标签 18 枚。确认弹窗提交中 Esc 不关闭且取消按钮 disabled 已断言 |
| T02 | passed | 同上 | 同上（`--grep AC-11` 用例） | AC-11。点外部与 Esc 关闭后 `summary` 均 `toBeFocused`，`open` JS 属性回 false |
| T02 | passed | `pnpm --filter @apps/web typecheck`；`pnpm --filter @apps/web lint` | — | 任务级机器门：两条均退出 0 |
| T03 | passed | `$env:FW_SLOT=2; pnpm exec playwright test --config=playwright.demo.config.ts web-screenshots` | `docs/work/FW-054-web-style-components/evidence/components-review-1440.png`、`components-detail-1440.png`、`lightbox-1440.png`、`sheet-1440.png`、`tooltip-1440.png` | AC-04 续。起 14:29 止 14:47（Asia/Shanghai）。截图见列表行四态、队列分段、筛选胶囊、分数环四态、反馈横幅四语义、审核项卡三态、照片三态、行内展开、Tooltip、Sheet、聊天四态、照片放大浮层。浮层断言：Lightbox Esc 后焦点回「放大照片」触发器；Sheet Esc 后关闭；Tooltip 键盘焦点触发、Esc 后 count 0 |
| T03 | passed | `pnpm --filter @apps/web typecheck`；`pnpm --filter @apps/web lint` | — | 任务级机器门：两条均退出 0 |
| T04 | passed | `$env:FW_SLOT=2; pnpm exec playwright test --config=playwright.demo.config.ts web-screenshots` | `docs/work/FW-054-web-style-components/evidence/gallery-1440.png`、`gallery-1024.png` | AC-05。起 14:47 止 15:14（Asia/Shanghai）。1440 与 1024 各一张整页图；页内保留唯一「审核队列」h1；无「主管」与 Northbean；数据全部页内静态（fixtures.ts），照片用占位图 |
| T04 | passed | 同上 | `docs/work/FW-054-web-style-components/evidence/visual-check.json` | AC-06。1440 与 1024 各跑一次，原样输出：`{"url":"/_design-samples","viewport":"1440×900","texts":424,"hScroll":null,"cutText":["「周敏敏敏敏敏敏敏敏敏敏敏敏敏」文字宽 192 框宽 136"],"overlap":[],"thinHeading":[],"fontNotLoaded":[],"smallTouch":[],"offPalette":[],"cutTextCount":1}`；1024 除 viewport 外完全相同。唯一 cutText 是 C24 长名截断样张的**预期**省略号（fw040:405-410 要求 nowrap+ellipsis+真截断），**不改**。挡使用、难看清问题为 0 |
| T04 | passed | `python scripts/gate.py web-baseline` | `tests/web-results/slot-3/fw047-web-baseline.json` | AC-08。门 passed，702.5s，HEAD b8117ab、代码指纹 d09ac8c1806aa351。41 项 / 35 passed / 5 预期失败 / 1 跳过 / 0 flaky 全部保持；fw040 用新的 background-color 断言通过；task-review 恢复通过；ui-foundation 失败身份按 P9 更新 |
| T04 | passed | `claude -p … --allowedTools Read`（claude CLI 2.1.296） | — | AC-09 Claude 审图：「没有『挡使用』或『难看清』的问题：两张图里控件未被裁切、卡片间无重叠，待判定/禁用按钮的浅灰文字肉眼仍可辨认，AI理由条、打回理由框、聊天气泡的层级关系清楚可读，色板与字体对照区排版整齐，未发现对比度不足或文字溢出的情况。」首次调用返回「本次等待模型响应超时」，缩到两张图重试后取得结论 |
| T04 | passed | 独立盲评子 Agent（只读截图，未给源码/spec/plan） | `docs/work/FW-054-web-style-components/evidence/live-fonts.json` | AC-09 盲评：总判「没有挡使用或难看清的硬伤」。6 条偏离逐条处理见「决策与偏差」。子 Agent 提的验证盲区（样张对不代表活组件对）已落成断言：活组件计算字体 pageHeading/sectionTitle/ringNumber 均 `"LXGW WenKai GB", sans-serif`，字重 500/500/400，正文 IBM Plex Sans |
| T04 | passed | `pnpm --filter @apps/web typecheck`；`pnpm --filter @apps/web lint` | — | 任务级机器门：两条均退出 0 |
| T05 | passed | 独立审查子 Agent（新会话，未写过这批代码、未参与讨论；只读 final-review.md + spec.md + plan.md + 四提交完整差异） | — | 起 15:16 止 16:20（Asia/Shanghai）。结论「不通过，4 条 finding」：F1 P2 C40「打回理由先用」未接线、F2 P2 C22 色板例外未进交接、F3 P3 输入悬停两处声明且禁用输入响应悬停、F4 P3 7 个无调用方 prop。八个失败域其余各项与 AC-01/02/03/05/06/07/09/10/11、写入面、测试两处改动、status-pill 删净、颜色字面量均已核对无问题 |
| T05 | passed | `pnpm --filter @apps/web typecheck`；`pnpm --filter @apps/web lint`；`$env:FW_SLOT=2; pnpm exec playwright test --config=playwright.web.config.ts task-review`；`… dashboard`；`… --config=playwright.demo.config.ts web-screenshots` | `docs/work/FW-054-web-style-components/evidence/visual-check.json` | 4 条 finding 复核：F1 打回块已改用 InlineExpand（triggerRef 指「打回」按钮），task-review 单跑 passed；F2 例外已写进「交接」第 1 条；F3 输入 hover 补 `:not(:disabled)`；F4 删掉 PageHeader.eyebrow/className/titleClassName 与 Segmented/FilterCapsule/FeedbackBanner 的 className（InlineExpand.className 因 F1 接线后已有调用方，保留）。dashboard 单跑 3 passed。对照页 5 用例 passed，visual-check 两宽仍只剩 1 条预期 cutText |
| T05 | passed | `python scripts/gate.py docs workflow`；`python scripts/gate.py web-baseline` | — | docs passed 0.3s；workflow passed 65.8s（162 项）；web-baseline passed 703.1s，HEAD d157779、指纹 ab39c63c46623a82，41/35/5/1 保持 |
| T05 | blocked | `FW_SLOT=2 python scripts/gate.py`（全量） | — | **未跑，按用户指令停下**：槽位问题已由 46c3c7b 解决（`runMobileE2e` 取环境槽位），但跑前 `git status` 查出 Mobile 侧有 3 个未提交文件，按「有就停下告诉我」执行。等 FW-053 停手、工作树干净再跑，跑完紧接着归档。15:26 那次全量门是在 Mobile 有未提交改动时跑的，结果不可用，不作证据 |
| T05 | passed | `$env:FW_SLOT=2; pnpm exec playwright test --config=playwright.demo.config.ts web-screenshots` | `docs/work/FW-054-web-style-components/evidence/live-fonts.json`、`components-review-1440.png`、`components-detail-1440.png` | 回修复核。6 用例 passed。新增「AC-04 浮层与行内展开的焦点与关闭自测」覆盖：确认弹窗焦点落取消 + Esc 后回触发器、带输入确认空/匹配两态、提交中 Esc 不关闭且双按钮禁用、Sheet 焦点进入 + Esc 回触发器、Lightbox 首张上一张禁用/下一张换图/原始尺寸 aria-pressed/Esc 回缩略图触发器、Tooltip 焦点触发 + Esc 隐藏且焦点留触发器、行内展开焦点进理由框 + Esc 回「打回」。字体换 1.7MB 子集后 live-fonts 实测 h1 仍 `"LXGW WenKai GB"` 500/24px |
| T05 | passed | 人工验收（方式 A） | — | 2026-12-01 用户原话「人工检查我这边已经看过：没问题」。三样（1440/1024 整体观感、真鼠标悬停手感、文楷与 Plex 渲染含分数环 100 与 50）全部通过；这句确认同时是推送授权 |
| T05 | passed | `$env:FW_SLOT=2; python scripts/gate.py` | — | 起 22:57 止 23:14（Asia/Shanghai）；六道门全部通过：docs 0.3s、workflow 57.5s、mobile-types 2.1s、mobile-lint 1.6s、mobile-e2e 257.0s、web-baseline 699.6s；合计 1018.1s。HEAD `a93d99a`，代码指纹 `7765e3fe67fcc3b3` |

## 交接

- 和讨论时不一样的：
  1. **分数环新色板只在对照页生效，控制台仍是旧钴蓝**（C22 例外）。2026-12-01 用户已裁决：**留给 FW-055**，在 Web 控制台根节点局部覆盖 `--fw-primary` 指向新主色；task-review 的相对断言照样成立，不改共享定义也不改断言。已记进 FW-055 plan「决策与偏差」。本单元不动测试。
  2. **统一键盘焦点把 web-baseline 登记的一条预期失败修好了**（ui-foundation 的 outline 1px）。按 P9 授权改了 `scripts/e2e-gates.mjs` 该条谓词，计数 41/35/5/1 不变；那条用例现在改为走到「退出登录」隐藏按钮才失败，与另两条同因。
  3. **文楷 Medium 已换成上游同一套子集**（1,705,440 字节，来自 `apps/mobile/assets/fonts`），26 MB 那份已从工作树删除；按用户要求 git 历史不改写，那 26 MB 仍留在历史里。
  4. 对照页 C03 页头样张标题用「门店日程安排」而不是「审核队列」——fw040:205 用非 exact 匹配，页内出现第二个同名 heading 会 strict mode 冲突。
  5. 新增 `tests/demo/web-screenshots.spec.ts`（P3 已批），5 个用例；`tests/demo` 未登记为 gate，不影响任何基线计数。
- 需要你测的（2026-12-01 用户收窄，只留三样）：
  1. 对照页 1440 与 1024 的**整体观感**。
  2. **真鼠标的悬停手感**（侧栏菜单项、列表行、按钮、输入）。
  3. **文楷与 Plex 的实际渲染**，重点看分数环的 100 与 50。
  其余（焦点归还、Esc 关闭、三个确认弹窗、照片放大、通知 Sheet、Tooltip）已改成 Playwright 用例自测，结果见证据表，不再占用你的时间。

## 回修

| 日期 | 用户原话 | 状态 | 改动或去向 | 提交 |
| --- | --- | --- | --- | --- |
| 2026-12-01 | 「C16 可点列表行：悬停、当前行、键盘焦点三态的左侧 2px 主色条压在文字上……给行内容留出左内边距，色条画在内边距里，四态下文字起点对齐；重截对照页并排图」 | 做了 | `.fw-list-row` 补 `padding-inline: var(--fw-web-space-3)`（12px），2px 内嵌条与 -2px 内缩焦点描边都落在内边距里；四态 padding 相同故文字起点一致。已重截 `components-review-1440.png` | 本次回修 |
| 2026-12-01 | 「这一条要你自己逐张看一遍对照页的所有交互态，同类问题一并改」 | 做了 | 逐张看了 shell / states / review / detail 四张分区图与整页图。同类只有一处：C44「加载中」样张实际渲染成失败态（无会话时签名链接立刻失败）。给 `EvidenceImage` 加 `pending`（AC-05 页内静态），该格现在真停在加载态。其余左条/描边处（侧栏菜单项 p-2、模板列表项 padding 8/10、AI 理由 border-l-2 + px-3、聊天 border-l-2 + pl-3、通知行 px-2）本来就有内边距，无压字 | 本次回修 |
| 2026-12-01 | 「文楷 Medium：删掉 26MB 那份，换成 apps/mobile/assets/fonts/LXGWWenKaiGB-Medium.ttf（1,705,440 字节，上游 v1.530，OFL，和 Web 现有的 Regular 是同一套子集）」 | 做了 | 已用 mobile 那份覆盖 `apps/web/src/assets/fonts/LXGWWenKaiGB-Medium.ttf`，实测 1,705,440 字节 | 本次回修 |
| 2026-12-01 | 「不另装 fontTools，不按页面用字再子集化：门店名、任务名是动态数据，缺字会掉回别的字体」 | 做了 | 未装 fontTools、未做任何子集化，直接用上游同一套子集 | 本次回修 |
| 2026-12-01 | 「重跑 live-fonts 实测，确认页头 h1 仍是 LXGW WenKai GB 500」 | 做了 | `evidence/live-fonts.json`：pageHeading `"LXGW WenKai GB", sans-serif` / 500 / 24px；字形指纹用例同时确认 Medium 与 Regular、系统 CJK 三者互不相同 | 本次回修 |
| 2026-12-01 | 「git 历史里那 26MB 不改写」 | 做了 | 未做任何 history rewrite；只在新提交里替换文件内容 | 本次回修 |
| 2026-12-01 | 「授权改 scripts/e2e-gates.mjs 的 runMobileE2e，FW_SLOT 改成『环境里有就用环境的，没有才用 1』，单独一次修正提交」 | 做了 | `FW_SLOT: process.env.FW_SLOT ?? '1'`，单独提交 46c3c7b | 46c3c7b |
| 2026-12-01 | 「你跑全量门一律 FW_SLOT=2。跑之前先 git status 确认没有 Mobile 那边（apps/mobile、tests/mobile、packages/tokens）未提交的改动；有就停下告诉我」 | 做了 | 纪律已执行：`runMobileE2e` 取环境槽位后，全量门将以 `FW_SLOT=2` 跑。**本次跑前 `git status` 查出 Mobile 又有未提交改动**（`apps/mobile/app/dev-components.tsx`、`apps/mobile/components/mobile/mobile-list-row.tsx`、`tests/mobile/component-gallery.spec.ts`），按指令停下并告知用户，未跑全量门 | 本次回修 |
| 2026-12-01 | 「交接给用户的人工检查只留三样：对照页 1440 和 1024 的整体观感、真鼠标的悬停手感、文楷和 Plex 的实际渲染（分数环 100 和 50）」 | 做了 | 「交接」已收窄成三条；Backlog「待人工验收」同步改写 | 本次回修 |
| 2026-12-01 | 「焦点归还、Esc 关闭、三个确认弹窗、照片放大、通知 Sheet、Tooltip 这些改成 Playwright 用例自测，结果记进证据」 | 做了 | 新增用例「AC-04 浮层与行内展开的焦点与关闭自测」。**自测抓出两个真缺陷并已修**：①确认弹窗 Esc 后焦点落到 body（Radix 未还焦点）→ `ConfirmDialog` 记住 opener 并在 `onCloseAutoFocus` 还回去；②账户菜单点外部还焦点会抢走被点控件的焦点 → 点在可聚焦控件上时不还 | 本次回修 |
| 2026-12-01 | 「分数环的偏差留给 FW-055：在 Web 控制台根节点局部覆盖 --fw-primary 指向新主色……不改共享定义也不改断言。在 FW-055 的 plan 里记一行」 | 做了 | 已记进 `docs/work/FW-055-web-review-slice/plan.md`「决策与偏差」；本单元「交接」第 1 条改为指向该裁决 | 本次回修 |

## 决策与偏差

- 2026-12-01 归档 Promote：`docs/specs/web-console.md`「窄屏布局」将审核工作区最大宽度记录为 1680px 并居中；`docs/context/design.md` 将 FW-041 钴蓝方向标为已被取代，记录当前 Web 色板、LXGW WenKai GB 标题与 IBM Plex Sans 正文，以及 `.fw-web-next` 作用域与桌面密度。
- 2026-12-01 下游复核：`python scripts/validate_docs.py --downstream FW-054` 列出活动单元 FW-055。其消费的 `web-tokens.css` 与共享组件路径均存在，批准规格中的用法与当前交付相符，无需改 FW-055。
- 2026-12-01 坑升迁复核：plan 记录的 Radix Esc 捕获阶段、Radix Portal 作用域继承、收起 details 的布局矩形和 pointerdown 焦点时序四项均已在 `docs/pitfalls.md` 记录，内容与最终规避方式一致。

- 2026-12-01 用户人工验收通过（原话「人工检查我这边已经看过：没问题」），三样收窄后的检查项全部通过，这句确认同时授权归档后推送。

- 2026-12-01 T05 修复 F1 时踩到可访问名子串冲突：InlineExpand 的 `role=group aria-label` 若含「打回理由」，`task-review.spec.ts:364` 的 `getByLabel('打回理由')`（默认非 exact）会同时命中分组与 textarea，strict mode 报错。分组名改为「填写打回原因」（不含该子串）后通过；第一次改成「打回理由表单」仍冲突，因为子串仍在。
- 2026-12-01 T05 修 workflow 门（`scripts/` 属常设授权）：`TemplateConsistencyTests` 的隔离根只拷 AGENTS/CLAUDE/docs/scripts/packages，不拷 `tests/`，导致 FW-055 spec 消费 FW-052 的 `tests/mobile/demo-day-script.ts`、`demo-screenshot-data.ts` 被误报 dependency-path；补拷 `tests/`（跳过 `*results*` 产物）。补拷后暴露第二处脆弱：隔离根带着仓库真实的 3 个活动单元，本用例再建 EX-001 就撞 `active-units-max 3`；该规则已有专门用例覆盖，故在副本里把上限放宽到 99，让本用例只测模板一致性。两处都改在 setUp，不动被测规则。
- 2026-12-01 T05 事实：一次 web-baseline 里 `dashboard.spec.ts` 报 `Protocol error (Page.handleJavaScriptDialog): Internal server error, session closed.`——浏览器会话崩，不是断言失败；单跑 3 passed，随后整门 passed。根因假设：与 Mobile 会话并发跑 Playwright 争资源。不作产品缺陷记。

- 2026-12-01 用户指令（并行槽位纪律）：同一工作树里 FW-053（Mobile）与 FW-054/055（Web）同时在写，两边 Playwright 都按 `FW_SLOT` 取槽并在 globalSetup 清库清存储，同槽会互相清数据。**本单元所有测试与截图一律 `FW_SLOT=2`，Mobile 固定 1**；只 `git add` 自己的文件，不用 `-A`／`commit -a`／`stash`；**跑全量 `python scripts/gate.py` 前先确认工作树没有 Mobile 未提交改动，有就停下告诉用户**。事实补记：15:26 那次全量门是在 Mobile 有未提交改动时跑的（工作树当时含 `apps/mobile/**` 6 个文件），mobile-e2e 对着移动中的目标跑，结果不可用；此后按本条执行。另记：`scripts/e2e-gates.mjs` 的 `runWebBaseline` 内部硬编码 `FW_SLOT:'3'`，不是命令行传入，槽 3 与 1／2 都不冲突；改它超出 P9 授权范围，未改。

- 2026-12-01 T04 回归修复（新失败，非预期失败）：`task-review.spec.ts:459-465` 断言「分数环弧色 == 该元素上的 `--fw-primary`」（相对断言，不是硬编码色值）。T03 把环色改成 `--fw-web-*` 后控制台页两者不等，用例红。**改回消费 `--fw-*`**，由 `.fw-web-next` 作用域重映射拿到新色板——对照页仍是新色，控制台保持旧值（符合非目标），用例不动即通过。这是本单元唯一一处「共享组件皮肤不做全局」的例外，原因是测试契约。
- 2026-12-01 T04 P9 触发并执行：统一键盘焦点（`:focus-visible` 选择器补 `summary` 与 `[tabindex]`）后，ui-foundation 登记的 outline 1px 预期失败被修好，该用例改为走到「退出登录」隐藏按钮才超时失败。按 P9 授权改 `scripts/e2e-gates.mjs` 该条谓词为 `locator.click` + `退出登录`（与另两条同因），计数 41/35/5/1 不变。
- 2026-12-01 T04 盲评 6 条逐条处理：①分数环大数字「回落黑体」——**不成立**，活组件计算字体实测 `"LXGW WenKai GB"` 400/30px（live-fonts.json），已补断言；②列表行悬停带左主色条——**不改**，step1 §7.2「表格行（可点/整行按钮）」明文规定「底 #F5F5F5 + 左 2px 主色条」，派发给盲评的约束摘要简化了这条；③账户菜单悬停格无中性底、展开格浅主底配墨色字——**已改**，补 `summary.is-hover` 强制态规则，`[open] summary` 补主色文字；④「打回理由展开中」摆的是收起态——**已改**，默认展开并另摆一格空理由（确认禁用）；⑤通知 Sheet 只有一条纯文本——**已改**，抽出 `NotificationRow` 并摆未读/已读/时间三行；⑥小项：11px 中文字号是 Figma 锁定字阶（讨论 1）**不改**；C07 主空态补可开始动作；筛选胶囊改按内容收宽；聊天管理员一侧左线改主色区分话轮。
- 2026-12-01 T04 事实：Claude 审图通道首次调用超时，缩短提示与图片数量后重试成功；结论原样记在证据表。

- 2026-12-01 T03 分工：派一个写入型子 Agent（同一时刻只有它一个写入型），写入面限 `segmented/filter-capsule/lightbox/feedback-banner/inline-expand.tsx` 与新文件 `web-overlays.css` 六个新建文件；主 Agent 负责既有组件抽取、样式接线与对照页。子 Agent 交付后主 Agent 核对了实际 diff 与两条门结果。
- 2026-12-01 T03 采纳子 Agent 的一处口径偏离：Segmented 未选中段悬停用 `--fw-web-hover-strong` 而非 `--fw-web-hover`——轨道本身就是 hover 色，段内同值等于没有悬停反馈。仍是同一套中性语言的加深一档，与 §7.2「选中再悬停底加深一档，不再换第二套语言」一致，不是第二套悬停语言。
- 2026-12-01 T03 修复：`.fw-spec__body--column` 原为 `flex-direction: column` 且继承 `flex-wrap: wrap`，column+wrap 的内在尺寸计算让审核项卡判定条溢出样张框、压住说明文字（visual-check 报 6 条 overlap）。补 `flex-wrap: nowrap` 后归零。
- 2026-12-01 T03 新增 prop：`ReviewItemCard.evidenceSrc`、`EvidenceImage.src` —— 对照页数据为页内静态（AC-05），不连签名链接；不传时行为与原来一致。
- 2026-12-01 T03 已证实的坑四条已写进 `docs/pitfalls.md`：Radix Esc 捕获阶段、Radix Portal 逃出作用域、收起 details 仍返回矩形、pointerdown 里还焦点吞点击。其中前两条对 FW-055 接线有直接影响。

- 2026-12-01 T02 修复：账户菜单点外部还焦点不能直接在 `pointerdown` 里 `focus()`——浏览器随后执行 mousedown 默认聚焦会把焦点抢走，且 `focus()` 会滚动页面导致这次点击丢失（实测第一下点击被吞）。改为 `requestAnimationFrame` 里 `focus({ preventScroll: true })`。
- 2026-12-01 T02 修复：新版 Chrome 收起的 `<details>` 用 content-visibility 跳过绘制，子元素仍返回布局矩形，visual-check 把收起的账户菜单按钮误判成遮挡（overlap 20 条）。补 `.fw-sidebar-user:not([open]) .fw-sidebar-user__menu { display: none }` 后 overlap 归零。**需在 T04 核对 web-baseline 三条「退出登录」预期失败的签名是否仍匹配**。
- 2026-12-01 T02 实现：按钮颜色从 Tailwind variant 类移到 `web-components.css` 按 `data-variant` 维护，侧栏菜单项皮肤从 `.fw-console` 作用域提为全局；对照页用 `.is-hover/.is-focus/.is-current` 强制态与真实伪类共用同一条声明。新增 `sidebar-account.tsx`（从 console.tsx 原样抽出 details/summary 结构）。
- 2026-12-01 T02 偏差：对照页 C03 页头样张标题用「门店日程安排」而非「审核队列」——fw040:205 用非 exact 的 `getByRole('heading', {name:'审核队列'})`，页内出现第二个同名 heading 会触发 strict mode 冲突。
- 2026-12-01 T02 事实：visual-check 剩 1 条 cutText「周敏敏敏…」是 C24 长名截断样张的**预期**省略号（fw040:405-410 要求 nowrap+ellipsis+真截断），不改。

- 2026-12-01 T01 事实：文楷 Medium 落 `apps/web/src/assets/fonts/LXGWWenKaiGB-Medium.ttf` 26,162,776 字节、Regular 1,735,448 字节（复制自 mobile，未改 mobile）、OFL.txt 5,173 字节。按 P8 原样落 TTF，未子集化（本机 fontTools 不可用）；Medium 体积代价已向用户点明，子集化留后续单元。
- 2026-12-01 T01 偏差：Chrome 把 `color-mix()` 的计算值序列化成 `color(srgb …)`，visual-check 脚本的 `hex()` 只认 `rgb()/rgba()`，因此派生色（primary-active、selected-hover、hover-strong、danger-strong）不进 offPalette 检查。脚本保持原样不改；palette 生成侧已补 `color(srgb …)` 解析，对照页色板也按 hex 显示。
- 2026-12-01 T01 偏差：字体「是否真的落到字形」不能用排版宽度判定——CJK 在文楷与等宽回退下都是全角 64px，宽度相同。改用 canvas 像素指纹取证（同字串分别用文楷 Medium/Regular、微软雅黑渲染后比较 alpha 通道指纹）。
- 2026-12-01 T01 实现：新增 `apps/web/src/styles/web-tokens.css`（`--fw-web-*` 语义与桌面密度）与 `.fw-web-next` 作用域重映射（theme.css）。共享组件的颜色消费 `--fw-web-*`（全局生效），密度消费 `--fw-density-*`（默认旧值，仅作用域内切新值），因此其余页面密度与字体不动。D-15 工作区限宽改在 `.fw-console-sheet`，删掉 `:has(.fw-review-heading)` 专属规则。

- 2026-12-01 批准：用户原话「批准，建议采纳的都加上，然后你直接开一个新单元去实施054」。P1/P3～P9 按推荐定案，P10/P11 采纳。P4：fw040:287 改查 background-color rgb(245,245,245)；P9：统一焦点若修好 ui-foundation 登记的 outline 预期失败，允许改 e2e-gates.mjs 失败身份行；P10：AC-11 账户菜单点外部还焦点。
- 2026-12-01 字体资源（P8）：文楷 Medium 复制自 `C:\Windows\Fonts\LXGWWenKaiGB-Medium.ttf`（已核实存在，24.95 MB，OFL；官方 GitHub release v1.530 不含 GB 变体，已查证），落 `apps/web/src/assets/fonts/LXGWWenKaiGB-Medium.ttf`，OFL.txt 随附（可从 .visual/design/fonts/LXGWWenKaiGB-OFL.txt 复制）；Regular 复制自 `apps/mobile/assets/fonts/LXGWWenKaiGB-Regular.ttf`（只读复制，不改 mobile）。格式用 TTF @font-face + font-display: swap（本机 fonttools 不可用，不引入子集化工具；bundle 体积记证据，子集化留后续优化）。

- 2026-12-01 AC 冲突检查（独立子 Agent 只读两份 spec，未参与讨论）：报 10 处口径/归属问题（h1 可访问名口径互斥、AC-10 例外清单缺 2 项、焦点统一缺例外子句、lightbox 上传人/序号与枚举归属、.fw-web-next 挂载归属、C16 与看板行 blanket 口径、结构枚举缺 3 组件、D-12 与去眉题措辞、G-C12/P1-13 采纳状态不明），已全部修入 spec；修后文本冻结待批。审查期间 spec 有并发编辑（FW-052 归档事实更新），审查以最终快照为准。

- 2026-12-01 事实：Claude 审图通道本机 claude CLI 2.1.296 可用；讨论阶段 spec/plan 草稿完成于 13:23（会话起点未打点，「值不值」评估以各任务证据起止时刻与 git 提交为准）。

- 2026-12-01 讨论：拆两单元（FW-054 变量+组件+对照页，FW-055 首片），均方式 A、同场验收；不满足接力门槛（≥3 单元或 ≥2 连续 B），按 relay.md「同场验收」串行。
- 2026-12-01 讨论：颜色全局只有共享组件新皮肤与 D-09 点名的看板分段悬停跟新主色；其余页面级旧取值保留到各自单元（`--fw-primary` 共享定义不改，品牌经别名保留）。
- 2026-12-01 讨论：visual-check `headingMinWeight` 取 500（文楷最重 Medium，D-03），偏离脚本默认 600，证据里注明。
- 2026-12-01 讨论：C12 部分成功不启用（G-D01 接口无逐对象结果）；对照页不摆。
- 2026-12-01 讨论：web-baseline 的 5 个预期失败必须保持失败身份（含「退出登录」两条与 ui-foundation outline 一条）；统一焦点若修好 outline 失败，按 P9 批准更新基线，否则保持现状。
- 2026-12-01 讨论：文楷 Medium 本地无文件（仓库只有 Regular），需新增 OFL 字体资源（P8）；IBM Plex Sans 沿用 theme.css 跨包引用 mobile node_modules 的既有模式。
- 2026-12-01 事实更新：FW-052 已归档（a940a2e），--data demo 造数模块可用；P2（active-units 改 conf）消解，批准时 active＝3。
- 2026-12-01 讨论：截图 spec 推荐落 `tests/demo/`（demo 配置 testDir，不进 web-baseline 计数）；若用户要求落 tests/web/ 则需批准更新 `scripts/e2e-gates.mjs` 计数与跳过身份（P3）。
