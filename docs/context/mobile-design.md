# Mobile 唯一视觉基线

本文件是 FloorWalk Mobile 的唯一视觉基线，定义 Mobile 专用 token、字体角色、公共组件状态和页面排版原则。设计源文件只存在本机 `.visual/design/`，不在仓库中，也不复制到仓库。排版与组件细节以本机 `b.css` 和 `components.html` 为准，七个店长页面以 `.visual/samples/r2/B/01-manager-today.html`、`02-manager-capture.html` 和 `.visual/design/pages/manager-records.html`、`manager-record-detail.html`、`manager-chat.html`、`manager-notifications.html`、`manager-profile.html` 为准。`.visual/` 只读，不入库。

FW-046 被否决的方向 A 不构成本基线。

## 品牌

品牌标记继续使用现有 `BrandMark` 资源，沿用已锁定的几何和颜色。Mobile 主色用于交互与状态，不替代品牌标记本身。

## Mobile token

Mobile 取值定义在 `packages/tokens/tokens.css` 的 `--fw-mobile-*` 变量中，通过 `node packages/tokens/generate-native.mjs` 生成到 `packages/tokens/native.json` 的 `mobile` 对象。通用 token 与 Web 取值保持现有值。

Figma 移动视觉变量由 `scripts/dev/figma-tokens.mjs` 按 `scripts/dev/figma-variables.json` 快照生成，只写入 `packages/tokens/tokens.css` 中的 Mobile 生成段。更新 Figma 变量时，通过官方远程 MCP 重新导出快照后再运行脚本；生成器不改共享 `--fw-*` 变量。变量名同时供 Native 生成和 Web Mobile 别名使用，改值后按脚本重建 Native token。

| 用途 | Native token | 值 |
| --- | --- | --- |
| 页面和表面 | `mobile.background`、`mobile.surface` | `#FFFFFF` |
| 正文与次级文字 | `mobile.foreground`、`mobile.mutedForeground` | `#1F1F1F`、`#595959` |
| 分隔线与输入框边界 | `mobile.border`、`mobile.input` | `#F0F0F0`、`#D9D9D9` |
| 品牌主色 | `mobile.primary`、`mobile.primaryPressed`、`mobile.primaryText` | `#1677FF`、`#0958D9`、`#0958D9` |
| 主色浅底 | `mobile.primarySoft`、`mobile.primaryTint` | `#E6F4FF`、`#E6F4FF` |
| 进行中和路线 | `mobile.route`、`mobile.routeStrong` | `#1677FF`、`#0958D9` |
| 成功 | `mobile.success`、`mobile.successText`、`mobile.successTint`、`mobile.successBackground` | `#52C41A`、`#389E0D`、`#F6FFED`、`#F6FFED` |
| 打回 | `mobile.warning`、`mobile.warningText`、`mobile.warningTint`、`mobile.warningBackground` | `#FAAD14`、`#D48806`、`#FFFBE6`、`#FFFBE6` |
| 逾期与不合格 | `mobile.danger`、`mobile.dangerText`、`mobile.dangerTint`、`mobile.dangerBackground` | `#FF4D4F`、`#CF1322`、`#FFF1F0`、`#FFF1F0` |
| 改判 | `mobile.change`、`mobile.changeText`、`mobile.changeTint` | `#722ED1`、`#531DAB`、`#F9F0FF` |
| 禁用 | `mobile.disabled`、`mobile.disabledForeground`、`mobile.disabledBackground` | `#BFBFBF`、`#8C8C8C`、`#F5F5F5` |
| 按下反馈与遮罩 | `mobile.pressedBackground`、`mobile.overlay` | `#E6F4FF`、`#1F1F1F` |

状态标签始终使用颜色、图标和文案共同表达。通过、进行中、打回、逾期、不合格、已改判、已提交和未开始对应组件定义中的语义状态。

| 尺度 | Token 与值 |
| --- | --- |
| 间距 | `mobileSpace` 以 4 dp 为单位，`xs=4`、`sm=8`、`md=12`、`lg=16`、`xl=20`、`xxl=24`、`xxxl=32`、`display=40` |
| 圆角 | `mobileRadius.control=10`、`primary=10`、`card=20`、`photo=16`、`large=24`、`pill=9999` |
| 字号 | `mobileType.xs=11`、`sm=12`、`base=14`、`lg=16`、`title=20`、`xl=20`、`2xl=24`、`display=30` dp |
| 卡片阴影 | `mobileShadow.card` 为 `0 2px 10px rgba(31, 31, 31, 0.06)` |
| 焦点阴影 | `mobileShadow.focus` 为 `0 0 0 3px rgba(22, 119, 255, 0.18)` |
| 最小触控尺寸 | 44 dp |

## 字体

采用 LXGW WenKai GB v1.530 Regular 上游 TTF，并用 3500 个常用汉字、数字、ASCII 与常用中英文标点截取子集。应用资源 `apps/mobile/assets/fonts/LXGWWenKaiGB-Regular.ttf` 为 1,735,448 字节，授权随附于 `apps/mobile/assets/fonts/LXGWWenKaiGB-OFL.txt`。`apps/mobile/app/_layout.tsx` 通过 `expo-font` 注册并加载 `LXGWWenKaiGB-Regular`。组件稿的 WOFF2 字体只用于本机设计预览，不加载进应用。

字体上游版本为 v1.530，Regular TTF 下载地址是 [LXGWWenKaiGB-Regular.ttf](https://github.com/lxgw/LxgwWenKaiGB/releases/download/v1.530/LXGWWenKaiGB-Regular.ttf)，许可证为 SIL Open Font License 1.1。仓库中的授权文件来自同版发布包。

子集字符表和 fontTools 4.68.0 临时安装目录留在本机 `.visual/design/.font-source/` 与 `.visual/design/.fonttools/`。字符表从 Jun Da 的现代汉字频率表中取常用汉字，再加 ASCII 和常用中英文标点。以下 PowerShell 命令从仓库根目录重建应用字体，输出与当前应用资源的 SHA-256 一致。

```powershell
$fw047PythonPath = (Resolve-Path '.visual/design/.fonttools').Path
$fw047PreviousPythonPath = $env:PYTHONPATH
try {
  $env:PYTHONPATH = $fw047PythonPath
  python -m fontTools.subset `
    '.visual/design/.font-source/LXGWWenKaiGB-Regular-v1.530.ttf' `
    '--text-file=.visual/design/.font-source/fw047-characters.txt' `
    '--output-file=apps/mobile/assets/fonts/LXGWWenKaiGB-Regular.ttf' `
    '--layout-features=*' `
    '--name-IDs=*' `
    '--name-languages=*'
} finally {
  $env:PYTHONPATH = $fw047PreviousPythonPath
}
```

页面标题、固定标签、状态文案、控件动作、日期与数字使用 LXGW WenKai GB。门店名、姓名、模板名、备注、验收要点、聊天文字和通知详情属于用户输入或接口内容，统一使用系统正文字体，避免子集没有覆盖用户数据时出现缺字。正文规则通过 `MobileText` 的 `body` 角色实现；其余固定标签、标题和数字按组件角色选择文楷。

## 公共组件

公共组件在 `apps/mobile/components/mobile/` 中实现，复用以上 Mobile token。实现状态按 `.visual/design/components.html` 对齐。

| 组件 | 代码入口 | 视觉与状态 |
| --- | --- | --- |
| 品牌行 `MobileBrandRow` | `apps/mobile/components/mobile/mobile-brand-row.tsx` | 店长首页显示品牌标记、门店名、店长姓名和日期；日期靠右，门店名在窄视口可收缩。管理员可使用尾部操作插槽。 |
| 底部导航 `MobileBottomBar` | `apps/mobile/components/mobile/mobile-bottom-bar.tsx` | 店长顺序为「今日待巡、记录、通知、我的」，当前页使用主色图标、标签和选中底面。管理员保留独立导航结构。 |
| 顶部区 `MobileTopBar` | `apps/mobile/components/mobile/mobile-top-bar.tsx` | 支持标题、说明、返回与尾部操作；标题层级、触控尺寸和安全区符合页面用途。 |
| 状态标签 `MobileStatusTag` | `apps/mobile/components/mobile/mobile-status-tag.tsx` | 状态色、图标和文案共同表达状态；支持待审、进行中、已完成、通过、已提交、打回、逾期、不合格、已改判、未开始、暂不可用及紧凑、汇总和纯文字变体。 |
| 进度条 `MobileProgressBar` | `apps/mobile/components/mobile/mobile-progress-bar.tsx` | 支持空、部分、全部和混合分段，分段等宽连续排列。 |
| 任务行 `MobileTaskRow` | `apps/mobile/components/mobile/mobile-task-row.tsx` | 按时间展示时间、任务名、模板名或说明与状态；首片列表行之间不显示分隔线。 |
| 入口行 `MobileListRow` | `apps/mobile/components/mobile/mobile-list-row.tsx` | 默认、按下和禁用状态，主标题、说明和尾部状态或操作按层级排列。 |
| 空状态 `MobileEmptyState` | `apps/mobile/components/mobile/mobile-empty-state.tsx` | 图标、标题、说明和可选下一步并列，内容区留白稳定。 |
| 加载状态 `MobileLoadingState` | `apps/mobile/components/mobile/mobile-loading-state.tsx` | 支持初次骨架、保留内容刷新和局部提交。 |
| 错误状态 `MobileErrorState` | `apps/mobile/components/mobile/mobile-error-state.tsx`、`apps/mobile/components/mobile/error-banner.tsx` | 支持局部加载失败并重试、提交失败并保留上下文。 |
| 按钮 `MobileButton` | `apps/mobile/components/mobile/manager-ui.tsx`、`apps/mobile/components/mobile/primary-button.tsx` | 主、次、危险、禁用和加载状态，并有按下与焦点反馈。 |
| 文字链接 `MobileTextLink` | `apps/mobile/components/mobile/mobile-text-link.tsx` | 支持内联与容器展示，以及默认、按下、聚焦和禁用状态。 |
| 返回行 `MobileBackRow` | `apps/mobile/components/mobile/mobile-back-row.tsx` | 默认、按下和聚焦状态，保留调用方提供的文案、访问名称和回调。 |
| 页面标题区 `MobilePageHeading` | `apps/mobile/components/mobile/mobile-page-heading.tsx` | 支持纯标题、标题加副标题和标题加摘要数字。 |
| 输入框 `MobileTextField` | `apps/mobile/components/mobile/mobile-text-field.tsx`、`apps/mobile/components/mobile/admin/admin-fields.tsx` | 支持空、聚焦、已填、错误和禁用状态；管理员文本输入保持受控值。 |
| 照片位 `MobilePhotoSlot` | `apps/mobile/components/mobile/manager-task-ui.tsx` | 支持已拍、空位、上传中和失败状态；失败态提供重试入口。 |
| 卡片 `MobileSurfaceCard` | `apps/mobile/components/mobile/manager-data-ui.tsx` | 白色表面、浅分隔边界和轻阴影用于独立信息组。 |
| 选择器 `AdminSelect` | `apps/mobile/components/mobile/admin/admin-fields.tsx` | 收起态支持未选、已选、错误和禁用；展开由 Expo 系统界面呈现。 |
| 开关 `MobileSwitch` | `apps/mobile/components/mobile/mobile-switch.tsx`、`apps/mobile/components/mobile/admin/admin-fields.tsx` | 支持开、关、聚焦和禁用状态。 |
| 复选框 `MobileCheckbox` | `apps/mobile/components/mobile/mobile-checkbox.tsx` | 支持未选、已选、部分选中和禁用状态。 |

## 页面排版

- Mobile 页面画布为白色，页面边距通常为 16 dp，分组使用轻分隔线或浅色表面。
- 品牌蓝用于主要动作、焦点和当前位置。成功、打回、危险、改判与未开始分别使用各自语义状态。
- 交互对象的触控区域至少为 44×44 dp。按下反馈不移动布局，键盘焦点保持清晰。
- 可滚动页面处理顶部和底部系统安全区。底栏保留系统手势区，键盘打开时主要输入和发送操作仍可触达。
- 标题与固定操作使用固定字号层级。用户输入和接口返回的长文本使用系统正文字体，并截断或换行，避免撑破横向布局。
- 任务详情的店长自评选项按标签自然宽度显示，并保持至少 44 dp 的触控高度，不拉伸占满剩余横向空间。
- 图片、照片说明和消息正文适配现有字段。设计稿使用的图库图片只留在 `.visual/`，应用、测试和取证使用合成照片。
- 今日待巡首片在 390×844 与 360×844 两档保持无横向滚动、截断和重叠；品牌行位于首屏任务内容之前，底部导航保留系统手势安全区。
- 今日首片任务行以任务名为主标题、模板名为副行；进度条使用等宽连续分段，日程行之间不加分隔线。
- 今日首片主卡提供「巡检沟通」入口并进入对应聊天页，不在任务卡内嵌聊天内容。

## 今日待巡首片样板

首片版式来源为 `apps/mobile/components/mobile/today-screen.tsx` 和对应共享组件。Figma 设计源与并排参照只保存在本机 `.visual/`，不入库。具体可见行为以 `docs/specs/mobile-inspector.md` 和 `docs/specs/chat.md` 为准。

## 数据边界

设计稿里没有现有接口字段的内容不展示，不构造本地草稿、模板照片、巡检人姓名、聊天关联模板名或审核事件。已有接口字段按页面层级组织和展示；业务请求、权限、取数与提交语义仍以 `docs/specs/` 对应章节为准。

`.visual/` 下的设计 HTML、CSS、图库照片、原始字体、字符表和截取工具都只在本机保留，不入库。
