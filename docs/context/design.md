# Web 控制台设计基线

本文件记录 Web 当前视觉取值与用法。后续 Web 视觉单元以本文件和 `packages/tokens/tokens.css` 为准；共享系统事实见 [工程骨架](../specs/workspace.md#共享设计系统)。

## 方向与范围

FW-041 的方向 01「钴蓝运营台」已由 FW-054 的 Web 视觉基线取代。新视觉基线在 `.fw-web-next` 作用域内使用纯白画布、Ant Design 蓝色主色、LXGW WenKai GB 标题和 IBM Plex Sans 正文；共享组件的新皮肤全局生效。其他页面保留既有页面级字体与密度，后续按各自工作单元迁移。

FW-041 当时完成总部看板与模板编辑两张样板页。系统只使用浅色底，不提供主题切换，不按商家更换颜色。Mobile 页面样式不在 FW-041 范围内，Native token 映射仍由 `packages/tokens/generate-native.mjs` 从共享 CSS token 生成。

## 色彩

Web 新视觉层在 `apps/web/src/styles/web-tokens.css` 以 `--fw-web-*` 别名消费 `packages/tokens/tokens.css` 的 `--fw-mobile-*` 颜色；共享 `--fw-primary` 和 `--fw-accent` 定义不变，品牌资产通过别名保留。派生色由语义变量经 `color-mix()` 生成。

| 用途 | Web 语义变量 | 实际值 |
| --- | --- | --- |
| 画布与表面 | `--fw-web-canvas`, `--fw-web-surface` | `#FFFFFF` |
| 前景与次级内容 | `--fw-web-ink`, `--fw-web-muted` | `#1F1F1F`, `#595959` |
| 分隔线与控件边框 | `--fw-web-line`, `--fw-web-line-strong` | `#F0F0F0`, `#D9D9D9` |
| 主色与主色文字 | `--fw-web-primary`, `--fw-web-primary-text` | `#1677FF`, `#0958D9` |
| 当前项 | `--fw-web-selected`, `--fw-web-selected-text` | `#E6F4FF`, `#0958D9` |
| 可点悬停 | `--fw-web-hover` | `#F5F5F5` |
| 成功 | `--fw-web-success`, `--fw-web-success-text`, `--fw-web-success-tint` | `#52C41A`, `#389E0D`, `#F6FFED` |
| 警告 | `--fw-web-warning`, `--fw-web-warning-text`, `--fw-web-warning-tint` | `#FAAD14`, `#D48806`, `#FFFBE6` |
| 危险 | `--fw-web-danger`, `--fw-web-danger-text`, `--fw-web-danger-tint` | `#FF4D4F`, `#CF1322`, `#FFF1F0` |
| 变化 | `--fw-web-change`, `--fw-web-change-text`, `--fw-web-change-tint` | `#722ED1`, `#531DAB`, `#F9F0FF` |
| 禁用 | `--fw-web-disabled-background`, `--fw-web-disabled-text`, `--fw-web-disabled-line` | `#F5F5F5`, `#8C8C8C`, `#BFBFBF` |
| Logo 描边与圆点 | `--fw-web-brand-stroke`, `--fw-web-brand-dot` | `#365DE8`, `#058D84` |
| 遮罩 | `--fw-web-overlay` | 共享遮罩色与透明色混合 |

状态同时使用文字或图标表达，不仅依赖颜色。通过状态用成功色，不合格状态用危险色，待审核或审核中使用品牌色，中性状态保留中性色。

## 字体与尺寸

`.fw-web-next` 作用域内，标题与大数字使用 LXGW WenKai GB（Regular、Medium），正文使用 IBM Plex Sans，并按需回退到 Noto Sans SC、Microsoft YaHei、PingFang SC 和系统无衬线字体。字体由 `--fw-web-font-heading` 与 `--fw-web-font-body` 提供；其他页面继续使用既有 Web 字体，直到各自迁移。

`.fw-web-next` 的桌面字阶为 11、12、14、16、20、24、30px，正文 14px；正文行高为 1.5714，标题行高为 1.4，紧凑行高为 1.25。默认控件高 32px，小控件高 24px，大控件高 40px；列表行按 Ant Design default 密度，内边距 16px、最小高度 54px。控件圆角 6px、卡片圆角 8px、标签圆角 4px。工作区最大宽度 1680px 并居中。桌面间距为 4、8、12、16、20、24、32、40px，另有 6px 档。这些值由 Web 密度变量提供，其他页面继续使用既有密度。

既有共享间距基准 `--fw-space-unit` 为 `4px`；`xs/sm/md/lg/xl/xxl` 分别为 `4/8/16/24/32/48px`。`.fw-web-next` 使用单独的桌面密度间距 token，其他页面继续消费既有 `--fw-space-*` 值。

## 表面、圆角与阴影

新视觉作用域中的控件圆角为 `6px`、卡片圆角为 `8px`、标签圆角为 `4px`。其他页面暂用原有圆角值。

| 层级           | 变量             | 阴影                                                   |
| -------------- | ---------------- | ------------------------------------------------------ |
| 贴面卡片与导航 | `--fw-shadow-xs` | `0 1px 2px` 前景色 `4%`，加描边色 `60%` 的 `1px` 轮廓  |
| 编辑面板与悬停 | `--fw-shadow-sm` | `0 4px 12px` 前景色 `7%`，加 `0 1px 2px` 前景色 `4%`   |
| 弹出层与模态层 | `--fw-shadow-md` | `0 12px 30px` 前景色 `13%`，加 `0 3px 8px` 前景色 `7%` |

页面底层使用画布色，导航与固定顶栏使用卡片表面，卡片通过描边和浅阴影与画布分离，弹出层和模态层使用浮层变量及中层阴影。避免连续叠放卡片，页面主区域保持平面布局。

## 导航与组件状态

桌面控制台使用左侧分组导航、固定顶栏和可滚动的主内容区。新视觉作用域的当前导航项用浅主色底和侧边标记；内容区按标题、操作、指标或表单、数据表的顺序组织。窄桌面将指标改为双列，模板列表与编辑区在可用宽度不足时纵向排列。

新视觉作用域中的按钮、侧栏项、表单控件、列表行和浮层都应保留以下状态：

- 默认状态以语义变量提供可读文字、表面和描边。
- 可点元素悬停使用中性底色 `#F5F5F5`；表格行等整行按钮按组件规则保留左侧主色标记。
- 当前或选中元素使用浅主色底 `#E6F4FF` 和主色文字 `#0958D9`，不与悬停状态混用。
- 键盘焦点使用 `2px` 主色描边并偏移 `2px`；输入类控件另加主色焦点外发光，不能只依赖悬停。
- 禁用状态使用 `#F5F5F5` 底色与 `#8C8C8C` 文字并阻止操作；保存中时表单控件禁用并显示状态文字。
- 状态变化使用 `--fw-motion-fast`。
- 加载状态使用可访问的 `role="status"` 和明确文案；空状态使用图标与说明文字；错误状态使用 `role="alert"` 和危险语义色。

表格保留列标题与数字对齐，关键判定状态使用文字标签和语义底色。看板统计周期与统计维度是分开的控制组，门店、店长和日期统计视图互斥。

模板编辑的保存操作区固定在当前编辑区域的可视底部，首屏与滚动编辑时均可找到；使用卡片底色和分隔描边，与输入内容保持边界。

## 动效与减少动态

| 变量                   | 时长 / 曲线                      | 用途                             |
| ---------------------- | -------------------------------- | -------------------------------- |
| `--fw-motion-fast`     | `120ms`                          | 按钮、输入和导航的短反馈         |
| `--fw-motion-normal`   | `180ms`                          | 面板展开、维度内容切换、列表变化 |
| `--fw-motion-slow`     | `340ms`                          | 看板指标数字淡入并轻微上移       |
| `--fw-motion-page`     | `180ms`                          | 页面 View Transition             |
| `--fw-ease-standard`   | `cubic-bezier(0.2, 0, 0, 1)`     | 通用状态切换                     |
| `--fw-ease-emphasized` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | 数字与列表进入                   |

列表结构变化使用浏览器 View Transitions API。模板检查项的截图与更新回调执行期间，表单、模板选择和模板页操作暂时禁用，回调完成即恢复，避免旧草稿覆盖当前编辑；结构更新基于最新列表状态。浏览器不支持时直接更新。`prefers-reduced-motion: reduce` 下取消动画与过渡，按下状态不位移。

## 品牌与点缀

FW-044 的 Web 品牌规则沿用共享 token，不新增颜色变量。Logo 使用 L1「F 字动线」，竖笔与顶边构成路线，中横收在青色检查点；用于侧栏、favicon 和四个认证表单头。登录、注册、找回密码与强制改密共用 H5 蓝底平面与巡检单主视觉及 C1 文案。路线经过检查点时逐项点亮巡检单勾选，进入页面仅播一次，停在静态终态。

认证主视觉只用「描画」路线、「点亮」检查点两类品牌动效。空状态插画采用 E1 线稿，共用今日任务、模板清单加号、通知点阵三张图，映射见 [Web 控制台规格](../specs/web-console.md)。审核详情页头常驻 R2 分段圆环和当前分数，逐项按当前判定着色；仍属系统缺交的条目留空轨道，后续人工改判按当前结果着色并保留缺交历史。12 项及以下的圆头弧段在扣除线帽覆盖后保留 10°可见间隙；超过 12 项时无间隙并合并相邻同色弧段。审核完成或成功改判时按判定结果播放一次；其余工作区不增加品牌动效或静态装饰。通用次级按钮和功能性提示的悬浮或强调使用品牌蓝，青绿色用于检查点和成功状态。所有品牌色取自 `packages/tokens/tokens.css`，派生色使用 `color-mix()`；`prefers-reduced-motion: reduce` 下直接显示终态。
