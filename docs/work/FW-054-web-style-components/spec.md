# Web 视觉步骤五（一）：样式变量层与组件对照页

> ID：`FW-054`
>
> 状态：`approved`

## 目标

Web 语义变量层建在 `apps/web`（颜色别名 `--fw-mobile-*`，品牌资产保留），桌面密度另建；首片用到的共享组件按新方向改好，`/_design-samples` 改成组件对照页摆出每个状态，1440/1024 截图与 visual-check 过关。对照页过了才做首片（FW-055）。

## 非目标

- 不做首片「审核队列 + 审核详情」页面还原（FW-055）。
- 不做其余页面的视觉整理：其余页面保留旧密度、旧字体与旧页面级取值；共享组件（按钮、输入、侧栏、状态标签等）的新皮肤随组件全局生效，页面布局不动。
- 不动 `packages/tokens`、`apps/mobile`、`scripts/dev/figma-tokens.mjs`（FW-053 在用）；不碰工作树里 FW-052 的未提交改动。
- 不新增 antd 依赖：形态照 antd，实现用现有 Radix UI + Tailwind v4 + lucide-react。
- 不交付 Figma 页面稿与 Figma 组件；Figma 只用于变量核对（本 spec 讨论 1 已实时取证）与 FW-055 末尾的参照抓取。
- 不收掉 `window.confirm`/`window.prompt`（门店、人员页，留各自页面单元）；C12 部分成功本轮不启用（G-D01 默认：不造不画）。
- 不做 `/console` URL 化（D-22）；不合并通知目标第二套详情（G-P06 默认保留两套）。
- 不引入分页（G-P02 默认）；不改通知 20 条上限（G-P05 默认）。

## 验收标准

- AC-01（`用户要求`）：`apps/web` 新增语义变量层，颜色全部别名到 `packages/tokens/tokens.css` 的 `--fw-mobile-*`（主色 `#1677FF`、纯白底 `#FFFFFF`），不写颜色字面量；共享 `--fw-primary` 定义不改，Logo 描边 `#365DE8`、圆点 `#058D84` 经 `--fw-primary`/`--fw-accent` 别名保留；讨论 1 对照表逐项落地，不一致项有去向。
- AC-02（`用户要求`）：Web 桌面密度层另建并变量化：正文 14px、默认控件高 32px（小控件 24px）、列表/表格行按 antd default 尺寸、圆角控件 6px / 卡片 8px；字号、行高、间距、圆角、控件高度在页面里不写死。
- AC-03（`用户要求`）：标题与大数字用 LXGW WenKai GB（Regular / Medium 两档 `@font-face`，Medium 字体资源新增到 `apps/web`），正文用 IBM Plex Sans；在对照页与首片范围（`.fw-web-next` 作用域）生效，其余页面字体不动（D-03 是方向锁定，逐页落地）；本单元把作用域类挂到对照页根，首片挂载由 FW-055 落到 queue 分区内容（看板、今日视图与其余分区不入作用域）。
- AC-04（`用户要求`）：讨论 2 组件清单中标「本单元」的共享组件逐行按「复用 / 加变体 / 新建」落地（标「FW-055 接线」的页面改动行除外）；悬停、键盘焦点、禁用、选中按 step1 §7.2 统一一套：可点悬停中性底 `#F5F5F5`，当前/已选 `#E6F4FF` + 文字 `#0958D9`，焦点 2px 主色描边 offset 2px（输入类另加 `--fw-mobile-shadow-focus` 外发光），禁用底 `#F5F5F5` 字 `#8C8C8C`；看板分段悬停统一为中性底 `#F5F5F5`，fw040:287 改查 `background-color: rgb(245, 245, 245)`（2026-12-01 批准 P4，含义由「悬停用品牌主色」改为「悬停用中性底」）；若统一焦点使 web-baseline 登记的 ui-foundation 预期失败被修好且 P9 未批更新基线，则该元素焦点保持现状并记偏差，其余元素照常统一。
- AC-05（`用户要求`）：`/_design-samples` 改为组件对照页：路由保留、页内保留名为「审核队列」的 h1（fw040:205）；清掉「主管」废弃角色名与 Northbean 假数据（G-C03）；摆出清单内每个共享组件的每个状态（C12 除外，G-D01 不造不画；「看板门店行下钻」页面接线行除外）；数据为页内静态；1440 与 1024 各截一张整页图存本单元 `evidence/`。
- AC-06（`用户要求`）：对照页 1440、1024 各跑一次 `F:\project\workflow\tool\visual-check.md`「三 实现页」：palette 从 Web 变量层生成，`headingFont: /WenKai|文楷/i`，`minTouch: 0`，`headingMinWeight: 500`（文楷最重 Medium，D-03；脚本默认 600 不适用，记偏差）；输出原样贴进证据，每条写改了还是为什么不改；挡使用、难看清的问题清零。
- AC-07（`用户要求`）：AC 只认渲染结果（截图、浏览器算出的值），类型检查/lint 不算视觉证据；不改可见文字、可访问名称和信息量，讨论 3 列明的已批改动除外；测试依赖按讨论 4 逐条保留，fw040:287 期望值跟新主色改（D-09），若批准悬停变底色则断言属性一并改（讨论 4 单列）；不删用例。
- AC-08（`用户要求`）：机器门节奏：任务内只跑 `pnpm --filter @apps/web typecheck` 与 `pnpm --filter @apps/web lint`（未登记为 gate，直接跑并记证据）；对照页做完跑一次 tests/web 相关用例（fw040-responsive、ui-foundation、console、task-review、chat、notifications）；全量 `python scripts/gate.py` 只在最终代码审查任务跑一次；web-baseline 的计数与失败身份必须保持或按批准更新（讨论 4）。
- AC-09（`用户要求`）：交接前自查：逐张对照 step1 §7.2 状态表与组件清单；派一个没看过讨论的新子 Agent 只看截图盲评（oil-ui-pro `visual-review.md` 派发协议 + 工作区领域补充），挡使用、难看清清零；截图先交 Claude 审图，通过后再交用户。
- AC-10（`用户要求`）：每个任务证据记起止时刻（Asia/Shanghai），供 FW-055 交接「代码当稿这条路值不值」评估使用。
- AC-11（`建议采纳`）：账户菜单点外部关闭后焦点回 summary 触发器（补全 §7.2；fw040 点外部断言只查 open=false，不受影响）。2026-12-01 用户批准采纳，原话见「批准记录」。

### 讨论 1：变量对照（Figma `bGpPXwKvSOe9jiOLxAlATm`，官方远程 MCP `get_variable_defs` 实时取证，2026-12-01）

取证节点：Button `25:18`、状态标签 `176:9`、顶部上下文行 `178:84`、页面标题区 `178:94`、输入框 `178:159`、列表卡片 `178:165`、审核项卡 `178:227`、圆形分数徽标 `178:218`、任务列表 `178:112`、本月统计卡 `736:396`、分段切换 `178:276`。颜色与字体变量全部实时取到；尺寸类个别档（lg/2xl/display、space-5/8/10、touch-size）以 `.visual/figma.md` 变量集合记录为准（与实时取到的同集合变量一致）。

| Figma 变量 | 实时值 | tokens.css 对应 | 结论 |
| --- | --- | --- | --- |
| primary | `#1677ff` | `--fw-mobile-primary` | 一致 |
| primary-pressed | `#0958d9` | `--fw-mobile-primary-pressed` | 一致 |
| primary-soft | `#e6f4ff` | `--fw-mobile-primary-soft` | 一致 |
| primary-text | `#0958d9` | `--fw-mobile-primary-text` | 一致 |
| primary-tint | `#e6f4ff` | `--fw-mobile-primary-tint` | 一致 |
| success / success-text / success-tint | `#52c41a` / `#389e0d` / `#f6ffed` | `--fw-mobile-success*` | 一致 |
| warning / warning-text / warning-tint | `#faad14` / `#d48806` / `#fffbe6` | `--fw-mobile-warning*` | 一致 |
| danger / danger-text / danger-tint | `#ff4d4f` / `#cf1322` / `#fff1f0` | `--fw-mobile-danger*` | 一致 |
| change / change-text / change-tint | `#722ed1` / `#531dab` / `#f9f0ff` | `--fw-mobile-change*` | 一致 |
| disabled / disabled-text | `#bfbfbf` / `#8c8c8c` | `--fw-mobile-disabled` / `--fw-mobile-disabled-foreground` | 一致 |
| ink | `#1f1f1f` | `--fw-mobile-foreground` | 一致 |
| muted | `#595959` | `--fw-mobile-muted-foreground` | 一致 |
| line | `#f0f0f0` | `--fw-mobile-border` | 一致 |
| group | `#f5f5f5` | 无同名变量；同值 `--fw-mobile-disabled-background` | Web 层别名并注明语义（Figma color/group = 中性悬停底） |
| white | `#ffffff` | `--fw-mobile-background` / `--fw-mobile-surface` | 一致 |
| border-secondary | `#d9d9d9` | `--fw-mobile-input` | 一致 |
| logo-mark-stroke | `#365de8` | tokens 无品牌变量；同值 `--fw-primary` | Web 层 `--fw-web-brand-stroke: var(--fw-primary)`，不改共享定义 |
| logo-dot | `#058d84` | tokens 无品牌变量；同值 `--fw-accent` | Web 层 `--fw-web-brand-dot: var(--fw-accent)` |
| type/font/display | LXGW WenKai GB | `--fw-mobile-font-display` | 一致；Web 未加载字体文件 → 本单元补 |
| type/font/body | IBM Plex Sans | `--fw-font-sans` | 一致；Web 现消费 `--fw-font-web-sans`（Segoe UI 系）→ 作用域内切换 |
| type/size-xs…display | 11/12/14/16/20/24/30 | `--fw-mobile-text-xs…display` | 一致（lg/2xl/display 按 figma.md 记录核对） |
| spacing/space-1…10、space-6px | 4/8/12/16/20/24/32/40、6 | `--fw-mobile-space-*`（无 6px 档） | 桌面密度另建，不照搬 Mobile 间距 |
| shape/radius-sm…pill | 6/10/16/20/999 | `--fw-mobile-radius-*`（无 6px 档） | 桌面圆角另建：控件 6、卡片 8 |
| touch-size | 44 | 无 | Web 桌面 minTouch=0，不适用 |

**Web 现消费值与锁定值的不一致（旧 `--fw-*`，D-02 作废钴蓝方向）**：primary `#365de8`→`#1677ff`；background/ground `#f2f5fb`→`#ffffff`；foreground `#202944`→`#1f1f1f`；muted-foreground `#616f88`→`#595959`；border `#e0e6f0`→`#f0f0f0`；input `#cbd5e4`→`#d9d9d9`；success `#178567`→`#52c41a`；warning `#bc750e`→`#faad14`；destructive `#c63f51`→`#ff4d4f`；正文字体 Segoe UI 系→IBM Plex Sans；标题字体未加载→LXGW WenKai GB。落地方式：新 `--fw-web-*` 层 + 组件新皮肤 + 作用域内 Tailwind 语义重映射；其余页面旧取值保留到各自单元（`docs/context/design.md` 钴蓝方向 Promote 时作废改写）。

### 讨论 2：组件清单（step1 §8.1 全部 + §8.2 全部 + 队列/详情两行用到的其余组件）

| 组件 | 现有代码文件 | 做法 | 外观照 Mobile | 形态照 antd |
| --- | --- | --- | --- | --- |
| C01 侧栏 Sidebar | `components/ui/sidebar.tsx` + `console.css` 侧栏段 + `pages/console.tsx` | 加变体（新皮肤；结构、data-slot、details/summary 不动） | 色板与选中语言（浅主底+左条）；Mobile 无侧栏 | Menu inline 分组 |
| C02 顶栏 TopBar | `components/layout/header.tsx` | 加变体（铃铛/待我处理/触发器皮肤；桌面触发器冗余本单元不动，避免动 fw040:318 依赖） | 顶部上下文行（铃铛+角标） | Layout.Header |
| C03 页头 PageHeader | `console.css` `fw-page-heading` + 各页 | 新建共享组件（单排：标题+筛选+主操作；保留 `.fw-page-heading` 类名与 h1，D-12） | 页面标题区 | PageHeader 紧凑单排 |
| C04 返回行 BackRow | `review-detail.tsx`「返回队列」 | 复用（ghost 按钮加皮肤） | 返回行 | Button text + icon |
| C05 内容外壳 | `components/layout/main.tsx` + `console.css:96-115` | 加变体（整个工作区限宽 1680 居中，D-15；≥1920 才体现） | — | Layout.Content |
| C06 分区标题 | `fw-section-title` | 加变体（文楷 Medium 16px） | 区域标题 | Typography.Title level 5 |
| C07 空状态 Empty | `empty-illustration.tsx` + 各页 `fw-state` | 复用加变体（三张插画保留；主空态配插画、局部空项不配；筛选无结果保留条件可清除） | 空状态 | Empty |
| C08 加载 Loading | 各页 `fw-state` + LoaderCircle | 加变体 + 新建骨架屏变体（队列行/详情卡骨架，结构接近真实内容） | 加载状态 | Skeleton |
| C09 出错 Error | `error-banner.tsx` | 复用加变体（danger-tint 底 + danger-text 字；字段级 role=alert；局部失败可重试） | 错误状态 | Alert |
| C10 确认弹窗 Confirm | `confirm-delete-dialog.tsx` | 加变体（通用确认 + 带输入确认；对照页摆状态；门店/人员原生弹框迁移留各自单元） | 确认弹窗 | Modal.confirm |
| C11 提交反馈 | `templates-page.tsx:202` + `review-detail.tsx:358` | 复用（按钮内加载保持尺寸、aria-busy、sr-only 播报、成功 notice） | 底部操作栏提交中 | Button loading |
| C12 部分成功 | — | 新建但本轮不启用（G-D01：接口无逐对象结果，不造不画，对照页不摆） | 错误状态 | Alert + 结果分组 |
| C13 状态标签 StatusTag | `status-pill.tsx`（死代码）+ `labels.ts` + `fw-dashboard-status` | 新建 `status-tag.tsx` 接管并删除死代码 StatusPill；队列/详情用新标签；看板/今日徽章迁移留各自单元（G-C08） | 状态标签 | Tag |
| C16 可点列表行 ListRow | `queue-view.tsx` `fw-list-row` | 加变体（组件结构与皮肤：任务名主标题+副行排版槽位，对照页静态摆；真实队列数据接线在 FW-055；悬停/当前/焦点按 §7.2；整行仍是 button 含「查看任务」） | 任务行 / 列表卡片 | List.Item |
| C22 分数环 ScoreRing | `review-score-ring.tsx` | 复用加变体（新色板；播放逻辑、aria-label「审核评分…」不动） | 分数徽标 | Progress circle |
| C38 Sheet | `ui/sheet.tsx` + `notification-inbox.tsx` | 复用加变体（通知 Sheet 规格锁定；焦点行为不动） | 底部弹层（Web 形态为右侧 Sheet） | Drawer |
| C39 Dialog | `confirm-delete-dialog.tsx`（Radix Dialog） | 复用（焦点落安全项、提交中禁用） | 确认弹窗 | Modal |
| C40 行内展开 InlineExpand | `review-detail.tsx:315` 打回块 | 新建共享组件（打回理由先用；展开焦点进入、取消焦点回触发；门店/人员迁移留后续） | — | Collapse / Form inline |
| C42 Tooltip | `ui/tooltip.tsx` | 复用加变体（键盘焦点触发、Esc 隐藏） | — | Tooltip |
| C43 审核项卡 ReviewItem | `review-detail.tsx:188-360` | 加变体（线框结构：编号/标题/标签头、元信息、验收要点、AI 理由、照片、判定条；article、h3、aria-label「{标题}判定」不动） | 审核项卡 | Card |
| C44 照片证据 EvidenceImage | `evidence-image.tsx` | 加变体（加载中/失败重取可见；放大入口 FW-055；alt「检查项现场照片」不动） | 照片卡 | Image |
| C45 聊天面板 ChatPanel | `chat-panel.tsx` | 加变体（皮肤；aria/可见文字/轮询/发送逻辑不动） | 聊天气泡 | —（自定义） |
| C24 头像 Avatar | `console.tsx` 侧栏底 + `profile-page.tsx` | 复用（作为 C01 的状态之一摆出） | 头像 | Avatar |
| 新 队列分段 Segmented | —（现队列为上下两段） | 新建（待人工/今天已判定；role=group + button + aria-pressed，D-13 同款语义；选中不重挂载整块） | 分段切换 | Segmented |
| 新 筛选胶囊 FilterCapsule | — | 新建（本单元建好过对照页；FW-055 接线，D-18） | — | Tag closable |
| 新 照片放大浮层 Lightbox | — | 新建（本单元建好过对照页，含上传人与序号展示；FW-055 接线；Radix Dialog + 上一张/下一张/原始尺寸/关闭；Esc 焦点回缩略图，D-21） | — | Image.PreviewGroup |
| 新 判定反馈横幅 | — | 新建（本单元建好过对照页，静态文案示意；FW-055 接线，正式文案待产品确认） | 页首成功提示 | Alert |
| 改 看板门店行下钻（页面接线，非共享组件） | `dashboard-site-table.tsx` | FW-055 接线，本单元不摆（行可点 → 队列按店筛选；行高与表结构不动，护 fw040:104-114） | — | Table 行链接 |

**悬停表达裁决（oil 定，写理由）**：工作区里「可点」只用一种悬停语言——中性底 `#F5F5F5`；「当前/已选」只用主色浅底 `#E6F4FF` + 主色文字 `#0958D9`；焦点独立 2px 描边，不与悬停混用（step1 §7.2 三条全局规则；workspace-interaction「动效以连续和安静为先」）。理由：现状 6 种悬停语言 13 处规则是 D-08 点名要收掉的问题；文字色悬停（看板分段现状）与选中态文字色撞车，分不清「经过」和「选中」；antd Segmented 的形态参照也是中性 item 悬停 + 选中浅底。**因此看板分段悬停统一为变底色，fw040:287 断言从 color 改查 background-color（期望 rgb(245,245,245)）——含义从「悬停用品牌主色」变为「悬停用中性底」，按用户要求单列待批（讨论 4 决策点 P4）**；不批则回退为文字色变新主色（期望 rgb(22,119,255)，D-09 字面执行）。

### 讨论 3：decisions.md 与现有代码不同的条目——落不落、落在哪

| 条目 | 与现有代码的差异 | 本单元落不落 | 落在哪个文件 |
| --- | --- | --- | --- |
| D-19 任务名（G-P03） | 队列行、今日表、详情页头都不显示任务名 | 落（三处一起，最小改动：今日表只加列不改版式） | FW-055：`queue-view.tsx`、`review-detail.tsx`、`today-view.tsx`；可访问名称保持现状：详情 h1 aria-label 仍为门店名、队列行文本仍含模板名（M-02/M-12 分离手法） |
| D-18 看板下钻筛选（G-P14） | 看板门店行不可点，无门店详情页 | 落（不新建门店详情页；行点击 → 队列按 site.id 前端过滤 + 可清除胶囊） | FW-055：`dashboard-site-table.tsx`、`dashboard-view.tsx`、`console.tsx`、`queue-view.tsx` |
| D-20 自动定位/自动前进（G-P15） | 进详情不定位条目；判完不前进 | 落（左列仍按任务；进详情定位第 1 个待人工条目；判完前进下一条；整单无待人工项前进下一任务） | FW-055：`use-review-queue.ts`、`console.tsx`、`review-detail.tsx`；task-review.spec.ts 尾部断言适配（讨论 4 P5） |
| D-21 照片放大（G-P16） | 照片一律缩略图无放大 | 落 | FW-055：新建 lightbox 组件 + `evidence-image.tsx` 入口 |
| D-16 右面板上下排 | 1440 检查项与聊天并排（console.css:1362） | 落（检查项在上、聊天在下，全档上下） | FW-055：`review-detail.tsx` + `console.css`；web-console.md:47 Promote 时改 |
| D-15 工作区限宽 | 详情单独 1680 居中，其余 1280 | 落（整个工作区限宽 1680；1440 档不体现、≥1920 生效） | FW-054：`main.tsx`/`console.css`；web-console.md:47 Promote 时改 |
| D-17 队列详情并排常驻 | 详情替换整个主区 | 落 | FW-055：`console.tsx`（selected 与队列共存）、`queue-view.tsx`、`console.css` |
| 打回反馈文案（decisions §7 尾注） | 代码无判定反馈横幅 | 落（文案待批，讨论 4 P6） | FW-055：新建反馈横幅组件 + `review-detail.tsx` |
| 缺照片时的判定按钮（review-round1 P2-15） | 线框画三按钮可点；代码未上传且整单未判定时三按钮全禁用 | 落「保持禁用 + 补原因文字」（推荐，待批 P7）；不采纳线框三按钮可点（无证据判通过污染分数） | FW-055：`review-detail.tsx` 判定条 |
| D-09 看板分段悬停 | 现悬停改文字色 #365de8 | 落（期望值跟新主色；表达方式按 P4 裁决） | FW-054：`console.css:738` + `fw040-responsive.spec.ts:287` |
| D-10 对照页保留 | 旧样张页假数据、废弃角色名 | 落（保留路由与「审核队列」h1，清「主管」与 Northbean） | FW-054：`pages/design-samples.tsx` + `design-samples.css` |
| D-11 表格 role 保留 | — | 不动（人员/门店表本单元不改） | — |
| D-12 页头类名 h1 | — | 保留类名与 h1（单排只改排布）；去眉题属 FW-055 已批改动清单，不在 D-12 约束内 | FW-054/055 所有页头 |
| D-13 分段语义 | — | 保留（新队列分段用同款 group+button+aria-pressed） | FW-055 队列分段 |
| D-14 英文名/details | — | 不改 | — |
| D-23 聊天权限规格矛盾 | 代码已跟 chat.md | 代码不动；web-console.md:9 Promote 时改链接 chat.md | FW-055 Promote |
| G-C12 账户菜单点外部不还焦点 | Esc 已还、点外部未还 | 已采纳（P10，2026-12-01），见 AC-11 | FW-054：`console.tsx` closeOnOutsidePointer |
| G-C13 看板 key 重挂载 | 切维度整块重新入场 | 不落（其余页面，留看板单元） | — |
| M-03 通知正文区分 | 待产品定 | 不落 | — |
| M-04～M-11 各页文案/校验 | 其余页面 | 不落（留各自页面单元） | — |
| G-P06 通知目标复用详情 | 两套详情实现 | 不落（默认保留两套；线框 ④-2 的复用本单元不实现） | — |
| P1-13 部分判定中间态 | 判完最后一条待人工但整单未决的任务离开队列 | 不加第三段（D-20 已裁）；反馈横幅带「整单待判定 · 截止 HH:MM 自动判定」缓解为已采纳（P11，2026-12-01），由首片单元反馈横幅 AC 落地 | FW-055 反馈横幅 |

### 讨论 4：测试依赖保留方式（step1 §5.5 逐条 + 队列/详情行依赖）

| 约束/断言 | 出处 | 保留方式 |
| --- | --- | --- |
| 页面不许横滚（20 屏 × 受测宽度全 0） | fw040:94-97,311-313 | 新布局在 768/1440 均无页面级横滚；对照页作为 design-samples 屏受检；队列 768 档抽屉侧栏+上下堆叠 |
| #main 独立滚动容器 | fw040:428-441 | #main overflow-y:auto 保持；该测试在「门店日程安排」屏跑，队列双内滚区不影响；#main 自身仍可滚 |
| 顶栏 rect.top 不变（直接子元素选择器） | fw040:433-449 | Header 保持 `[data-slot="sidebar-inset"]` 直接子元素，不包 wrapper |
| 页面本身不滚 | fw040:450 | `.fw-console` height:100dvh overflow:hidden 保持 |
| 侧栏断点 1024 / data-mobile 计数 | fw040:52-54,320-324,368-371 | use-mobile 断点与 data-slot/data-mobile 结构不动，只换皮肤 |
| 抽屉焦点进入/关闭回触发器 | fw040:335-341,358-365 | Sheet 行为不动 |
| 抽屉关闭按钮「关闭」exact + 命中 | fw040:330-356 | 不动 |
| 键盘焦点 outline≠none 且 ≥2px | ui-foundation:34-37 | 新焦点规则 2px 满足；**风险**：该测试是 web-baseline 登记的预期失败（某元素 outline 1px），若统一焦点后该失败被修好，基线身份变化 → 需按 P3/P9 批准更新基线脚本，否则保持该元素现状 |
| 所有 img complete && naturalWidth>0 | ui-foundation:110-115 | EvidenceImage 签名链接加载保持；放大浮层图片同；对照页无外部 img（插画为 SVG） |
| 类名/data 属性不可改清单 | fw040:41,51,132,275-294,376-410,424-445；ui-foundation:61 | `.fw-console`、`.fw-page-heading`(h1)、`.fw-site-form`、`.fw-users-table`、`.fw-sidebar-user`(>summary、__identity strong)、`#main`、data-slot 三件、data-mobile 全保留 |
| 受测宽度与默认视口 1280×720 | fw040:8,50,320,368,383,422；playwright.web.config.ts | 不改配置；并排在 xl(1280) 及以上生效，1280 默认视口下 task-review 正常 |
| 对照页 heading「审核队列」 | fw040:205-206 | 保留该 h1 文案 |
| 看板「本月」hover 断言 | fw040:282-287 | **P4 待批**：推荐改查 background-color rgb(245,245,245)（统一中性底）；不批则改期望 color rgb(22,119,255)（D-09 字面） |
| 看板门店表 12 行 @1440 末行底 ≤900 | fw040:104-114 | 看板行高、字号、页头高度不动（看板不在密度作用域内）；下钻只加行内点击，不加行高 |
| 统计维度 group+button 语义 | fw040:226-248 | 不动（D-13） |
| 账户菜单 open JS 属性 / 点外部关闭 / Esc 回焦点 | fw040:276-294 | details/summary 不动；点外部关闭保持；G-C12 补焦点不影响断言 |
| 详情宽度 ≈ 主区内容宽 | task-review.spec.ts（detailSheetWidth） | `.fw-console-sheet` 保持为工作区外层包裹（队列+详情都在内），宽度仍等于主区内容宽 |
| 2560 档 sheet ≤1680 且居中 | task-review.spec.ts（wideLayout） | D-15 工作区限宽 1680 居中后仍满足 |
| 390/320 详情页头 identity 在 summary 上、环 144px、controls 在环左 | task-review.spec.ts（mobileHeader） | `fw-review-heading` 结构与窄屏规则保留（右面板窄档全宽堆叠） |
| 判定/改判/宽限期/分数环播放/待我处理计数 | task-review.spec.ts 全流 | 断言期望值全保留（h1 可见文字改任务名属 FW-055 已批改动，aria-label 保留门店名故 heading 断言不改）；**P5 待批**：整单判完自动前进后，尾部「summary 通过 / aria 100分 / 环不播放 / 计数回初值」断言改为先验证自动前进、再从「今天已判定」重新打开该任务继续改判断言（不删用例，只改断言顺序与定位） |
| 聊天 aria/文字/轮询/管理员发送 | chat.spec.ts | ChatPanel 只换皮肤，行为与名称不动 |
| 队列错误 403/409/422/断网/401 | console.spec.ts | ErrorBanner 文案与「刷新队列」保留；出错且空整块不渲染的语义保留 |
| 看板无条目判定按钮 | console.spec.ts | 看板不渲染详情面板，保持 |
| 两个「退出登录」预期失败 | console.spec.ts（web-baseline 登记） | **不修**：失败原因是测试未展开菜单直接点隐藏按钮，与本单元无关；保持失败身份 |
| 通知铃铛名「通知，N 条未读」/Sheet/导航 | notifications.spec.ts | 不动 |
| web-baseline 计数 41/35/5/1 | scripts/e2e-gates.mjs | **P3 待批**：截图 spec 放 tests/demo/（推荐，不进 web 配置计数）或 tests/web/（需同步更新基线脚本计数与跳过身份）；本单元不改 scripts 除非批准 |

**裁决结果（2026-12-01 用户批准）**：P1 拆 FW-054/055 两单元、均 A、同场验收；P2 已消解（FW-052 归档，active＝3）；P3 截图 spec 落 `tests/demo/web-screenshots.spec.ts`；P4 看板分段悬停统一中性底、fw040:287 改查 background-color rgb(245,245,245)；P5 task-review 尾部断言适配自动前进（整单判完先验前进，再从「今天已判定」重开该任务续验宽限期/改判）；P6 反馈横幅四案文案批准（文案全文写在首片单元 spec 的反馈横幅 AC 里）；P7 缺照片判定按钮保持禁用＋原因「未上传，上传后可判定」；P8 文楷 Medium 从本机系统字体目录复制（OFL，来源已核实）新增到 apps/web；P9 条件授权更新基线失败身份；P10 G-C12 点外部还焦点采纳（AC-11）；P11 中间判定横幅带「整单待判定 · 截止 HH:MM 自动判定」采纳。

## 验收方式

`A 人工验收`

用户验：对照页 1440/1024 的组件状态、悬停/焦点/禁用手感、文楷与 Plex 渲染。Agent 跑机器门、代码审查与交接前自查（含盲评与 Claude 审图）。本单元不改认证/支付/权限/外部回调语义，无新增失败路径 AC；队列读取失败路径由 console.spec 既有测试覆盖（AC-08 跑）。截图用页内静态数据，不依赖 FW-052。

## 结构与契约

- `apps/web/src/styles/web-tokens.css`（新文件：`--fw-web-*` 语义变量 + 桌面密度变量；颜色全别名）→ AC-01、AC-02
- `apps/web/src/styles/theme.css`（WenKai Regular/Medium + IBM Plex Sans `@font-face`；`.fw-web-next` 作用域内 Tailwind 语义重映射）→ AC-03
- `apps/web/src/assets/fonts/`（WenKai Regular 复制自 `apps/mobile/assets/fonts`、Medium 新增，OFL 许可随附）→ AC-03
- 共享组件新皮肤与新组件：`status-tag.tsx`、`page-header.tsx`、`segmented.tsx`、`skeleton.tsx`、`inline-expand.tsx`、`lightbox.tsx`、`filter-capsule.tsx`、`feedback-banner.tsx`（命名以实现为准；后三者本单元建好过对照页，FW-055 接线）→ AC-04
- `/_design-samples` 组件对照页（路由保留）→ AC-05
- 写入面：`apps/web/**`、`tests/web/**`；例外（已批）：`tests/demo/web-screenshots.spec.ts`（P3，对照页与首片截图共用此文件，本单元建 gallery 测试）；`scripts/e2e-gates.mjs` 仅在 P9 条件触发（统一焦点修好登记的预期失败）时改失败身份行。
- 无 schema、对外接口、共享契约、生产配置键变化。

## 涉及的当前事实

- [`specs/web-console.md`](../../specs/web-console.md)「窄屏布局」：审核详情 1680 居中 → 整个工作区限宽 1680（1440 档不体现、≥1920 生效）
- [`context/design.md`](../../context/design.md)「色彩」「字体与尺寸」：钴蓝运营台方向作废，改 Mobile 锁定色值与字体（Promote 时改写）

## 依赖

- 无

## 批准记录

- 批准依据：用户原话「批准，建议采纳的都加上，然后你直接开一个新单元去实施054」（2026-12-01，含 P1/P3～P9 按推荐定案、P10/P11 采纳）
- 批准时间：`2026-12-01`
- 特殊授权：线内本地提交不推送；写入面例外已批（见「结构与契约」）；P9 条件触发时允许改 `scripts/e2e-gates.mjs` 失败身份行
- 归档产物：无
