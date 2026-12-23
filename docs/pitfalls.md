# FloorWalk 已知陷阱

只记录已经由代码、测试或实际故障确认且仍可能影响后续工作的经验，每条可核对。动手前按触发条件 grep 本页（[`AGENTS.md`](../AGENTS.md) 第 1 节），不通读；发现可复现的坑时立即追加，单元归档时复核 `plan.md`「决策与偏差」中的坑都已记录（[`howto/archive.md`](howto/archive.md)）。

改工作流规则的准入也是本页：没有对应失败条目的机制不加。

## 检索方式

按 `触发场景` 分组，不按时间排列——让"我正要做 X"能在读全文之前定位到相关条目。组名取自项目实际动作类型（构建与产物、依赖与包管理、认证与会话、数据库与迁移、渲染与样式……）；一组超过 8 条再分，只有一条时放 `其他`。一条陷阱属于多个场景时放最可能被查到的那组，另一组留一行链接。

## 记录格式

```markdown
### <短标题>

- 触发条件：什么动作或组合会碰到；写具体版本号
- 现象：可观察到的错误信息或行为
- 根因：已确认的机制，不是猜测
- 规避方式：已验证的做法，以及明确禁止的做法
- 验证方式：怎么确认已规避
- 失效条件：什么变化会让本条不再适用
- 首次记录：`FW-NNN`
```

`触发条件` 决定能不能被检索到，写不具体等于没记录。`失效条件` 决定什么时候该标过时——没有它，本页会随依赖升级慢慢变成误导；写一个能观察到的变化（版本号、工具能力、协作方式），不写"无"：工作流规则的失效条件写"无"，规则就永远退不出内核。条目过时后标注失效原因并保留，不删除。并行组试行期的坑记在 [`parallel-trial.md`](parallel-trial.md)，不记在这里。

## 陷阱清单

### `pnpm deploy --legacy` 把 workspace 包留成指向构建目录的符号链接

- 触发条件：多阶段 Dockerfile 里用 pnpm 11.21.0 `pnpm --filter @apps/api deploy --prod --legacy /out`，再把 `/out/node_modules` 拷进运行镜像。
- 现象：镜像能构建、能导出，容器启动后 `ERR_MODULE_NOT_FOUND: Cannot find package '@libs/shared'`；`ls -la /app/node_modules/@libs/` 显示 `shared -> ../../../repo/packages/shared`。
- 根因：workspace 没开 `inject-workspace-packages`，legacy deploy 不复制 workspace 依赖，只建相对符号链接；运行阶段没有构建阶段的 `/repo`，链接悬空。第三方依赖是实拷的，不受影响。
- 规避方式：运行阶段删掉该链接，把 `packages/shared/package.json` 和 `dist` 拷到 `node_modules/@libs/shared`（见 `apps/api/Dockerfile`）；它自己的依赖 `zod` 已在 `/out/node_modules` 顶层。不要只看构建成功就打包上传。
- 验证方式：`docker run --rm --entrypoint sh floorwalk-api:latest -c "cd /app && node -e \"import('@libs/shared').then(()=>console.log('ok'))\""` 输出 `ok`。
- 失效条件：workspace 开启 `inject-workspace-packages=true` 改用非 legacy deploy，或 API 不再依赖 workspace 包。
- 首次记录：修正模式 2026-12-03（部署）

### `deploy/.env` 留着模板占位符，打包时 Vite 报 Invalid URL

- 触发条件：复制 `deploy/.env.example` 后没改 `VITE_IMAGE_ORIGINS=https://<bucket>.<oss-endpoint-host>` 就跑 `.\deploy\package.ps1 web`。
- 现象：PowerShell 只显示 `web 镜像构建失败，旧包未改动。`；真正的报错埋在 Docker 输出中间：`failed to load config from /repo/apps/web/vite.config.ts`、`TypeError: Invalid URL`、`input: 'https://<bucket>.<oss-endpoint-host>'`。
- 根因：构建参数原样进 Vite，`vite.config.ts` 用 `new URL()` 解析 Origin 写进 CSP，含 `< >` 的占位符不是合法 URL。
- 规避方式：`package.ps1` 已在构建前拒绝含 `< >` 的公开键并报出键名；运行期键（`DATABASE_URL`、`OSS_*` 等）打包不读，占位符要到服务器上 api 启动才报，上传前逐个换成真实值。
- 验证方式：占位符未改时，`package.ps1 web` 在 `docker build` 之前就报 `deploy/.env 的 VITE_IMAGE_ORIGINS 还是模板占位符`。
- 失效条件：`.env.example` 不再用 `< >` 占位，或公开构建键改由别处校验。
- 首次记录：修正模式 2026-12-03（部署）

### Expo Web 改共享 token 后热重载不重新转换 CSS

- 触发条件：Expo SDK 58 / Metro（`expo start --web`）下改 `packages/tokens/tokens.css` 的自定义属性，再靠 HMR、浏览器 reload 或加 cache-bust query 取新值。
- 现象：Metro 日志只打 `Web Bundled … (1 module)`，`getComputedStyle(document.documentElement).getPropertyValue('--fw-mobile-*')` 仍是旧值；连试 reload、`?cachebust=` 导航都拿旧值。FW-053 验 AC-01 时把快照颜色改成 #123456 再改回，还原后页面仍显示 #123456。
- 根因：CSS 由 NativeWind 的 Metro transformer 在打包期转换，token 文件变化没有触发该 transform 失效，HMR 只重打了入口模块。
- 规避方式：跑完 `node scripts/dev/figma-tokens.mjs` 后用 `node scripts/dev/proc.mjs stop metro --slot N` + `start` 重启 Metro 再验；不要靠刷新判断脚本没生效。原生端读 `packages/tokens/native.json`，不受此影响。
- 验证方式：重启 Metro 后同一页面 `getComputedStyle` 立刻回到新值；FW-053 的 AC-01 往返实测按此取证（tokens.css／native.json／Expo Web 计算样式三处同步）。
- 失效条件：NativeWind 或 Metro 的 CSS transform 支持按依赖文件失效后重新核对。
- 首次记录：`FW-053`

### 平台覆盖文件（`.web.ts`／`.native.ts`）静默盖掉共享 hook

- 触发条件：`apps/mobile/components/mobile/` 下 `use-tab-colors` 有三份：`.ts`、`.web.ts`、`.native.ts`。只改其中一两份，再在没改的那个平台上验收（Expo SDK 58 / Metro）。
- 现象：typecheck、lint 全过，缺键的那个平台上颜色是 `undefined`。FW-053：Web 底栏选中文字成 `rgb(0, 122, 255)`、图标胶囊透明。FW-059：Expo Go 真机上品牌 logo 整个不画，只留空位，所有页面的品牌行都这样；Web 正常，Web 取证、截图、盲评都发现不了。
- 根因：Metro 按平台扩展名优先解析 `.web.ts`／`.native.ts`，`.ts` 只在两者都缺时用。三份是各自手写的实现，`b913d4c` 给 `.ts`、`.web.ts` 加了 `mobileLogoMarkStroke` 等 6 个键，`.native.ts` 没加。SVG `stroke`/`fill` 为 `undefined` 时不画，react-navigation 色值为 `undefined` 时回落默认色，都不报错。
- 规避方式：改这类 hook 先列出同名的三份文件，三份一起改，再比对三份的键集合是否一致；改 Mobile 样式的单元在 Android 模拟器（`Medium_Phone_API_37.0`，Expo Go）上看一遍再交付，不能只看 Expo Web。
- 验证方式：FW-053 `tests/mobile/bottom-bar-evidence.spec.ts` 的 barProbe 测到选中文字 `rgb(9, 88, 217)`；FW-059 补齐 `.native.ts` 六个键后，模拟器上登录页、今日页品牌行 logo 显示，用户真机确认。
- 失效条件：三份 hook 合并成一份，或平台版改为从 `.ts` 派生。
- 首次记录：`FW-053`（Web）；`FW-059` 补充原生端
### 测试时钟锚不住数据库 now() 与列默认值

- 触发条件：e2e/集成测试用固定或可推进的应用时钟（override `TASK_SCHEDULER_CLOCK`，或用 `--import` 预加载替换进程 `Date`）复现某个历史业务日，而读写路径里还有 PostgreSQL 的 `now()` 或 drizzle `defaultNow()` 列默认值。
- 现象：任务能按锚定日生成、`due_at`/`decided_at`/`uploaded_at` 也对，但 `GET /review/tasks` 的「今天已判定」恒为 0（窗口用 SQL `now()`），聊天记录、通知、巡检单的 `createdAt` 全落在真实运行日；按 `created_at DESC` 的分页顺序看起来对，时间文字却对不上帧。
- 根因：应用时钟只影响进程内 `new Date()`/`Date.now()`。`now()` 由数据库服务器求值，列默认值在 INSERT 未显式给值时同样由服务器求值，两者都不经过应用进程，注入或替换应用时钟都够不着。
- 规避方式：把读时间点统一到注入的时钟——查询里的 `now()` 改成绑定参数（`$n::timestamptz`），需要锚定时间的 INSERT 显式写 `created_at`，跨服务的时间用入参透传而不是各读各的；e2e 侧再叠加进程 `Date` 替换兜住裸 `new Date()`。禁止用 SQL 直插业务行或回填时间来「造」历史，也不要在测试库里另建 schema 或影子 `now()` 函数（AGENTS.md 第 12 节）。生产绑定保持真实时间，并留一条不注入时钟的测试，断言 `created_at` 与数据库 `now()` 相差在数秒内。
- 验证方式：`apps/api/src/tests/clock-production-binding.test.ts` 不 override 时钟，走上传、聊天、日程指派与 AI 上传接口后逐行比对六张表（inspections／inspection_items／chat_messages／notifications／inspection_tasks／ai_review_jobs）的 `created_at` 与 DB `now()`；`tests/mobile/demo-screenshots.spec.ts` 在锚定 2026-11-24 下自校验今日汇总 9/21/4、待人工 2、今天已判定 13。
- 失效条件：读写路径不再出现 SQL `now()` 与 `defaultNow()`（全部改为应用侧显式时间），或测试改用能整体控制数据库时间的设施时重新核对。
- 首次记录：`FW-052`

### Tailwind v4 max-w 尺寸被 spacing 同名 token 覆盖

- 触发条件：Tailwind CSS 4.2.2 使用 `max-w-sm/md/lg/xl`，且 `@theme` 同时定义 `--spacing-sm/md/lg/xl` 与 `--container-sm/md/lg/xl`。
- 现象：生成的 `.max-w-md` 使用 `max-width: var(--fw-space-md)`（16px），容器面板收缩或移出视口；只补 `--container-*` 后仍未恢复。
- 根因：max-width utility 会优先解析同名 `--spacing-*`；Tailwind 不会因 `--container-*` 存在而覆盖已命中的 spacing token。
- 规避方式：保留 spacing 尺寸语义，定义 `--container-xs` 至 `--container-7xl` 官方默认值，并用 `--max-width-*` 显式映射到对应 `--container-*`；不要通过页面 locator 或移除面板宽度约束掩盖。
- 验证方式：检查构建 CSS 中 `.max-w-md` 解析到容器值，并运行 `FW-036` 的 `tests/web/notifications.spec.ts` 验证通知 Sheet 可见、可点击。
- 失效条件：Tailwind 升级后 max-width 的主题解析优先级改变，或 spacing 与 container 命名不再冲突时重新核对。
- 首次记录：`FW-036`

### 内联尺寸容器作为 flex 子项时宽度收缩为零

- 触发条件：Tailwind CSS 4.2.2 中，`container-type: inline-size` 的元素作为 flex 子项，使用自动内联尺寸和 `margin-inline: auto`。
- 现象：元素及后代内容被压缩到零宽，页面看起来严重挤窄。
- 根因：自动交叉轴边距使 flex 项不执行拉伸；内联尺寸 containment 又令其内容固有宽度为零。
- 规避方式：需要占满主区时显式设 `width: 100%`，最大宽度与自动边距继续用于宽屏居中。
- 验证方式：浏览器测试比较容器宽度与父级内容宽度，并覆盖桌面、窄屏和宽屏。
- 失效条件：元素不再是带自动边距的 flex 子项，或移除 inline-size containment 后重新核对。
- 首次记录：`FW-044`

### 旧 Web 回归用例仍依赖邮箱登录与主管角色

- 触发条件：运行 `pnpm exec playwright test --config=tests/playwright.web.config.ts --workers=1`，而 `tests/web/chat.spec.ts`、`console.spec.ts`、`protocol.spec.ts`、`site-supervisors.spec.ts`、`ui-foundation.spec.ts` 尚未迁移到两层角色和登录名契约。
- 现象：2026-11-11 全量 Web 回归为 11 passed、19 failed、1 skipped；其中 17 项停在旧 `email` 登录字段、「邮箱」标签或已删除的 `supervisor` 行为，与日程页面无关。
- 根因：FW-024 删除主管角色并将认证字段统一为 `loginName`，这五份旧测试仍在使用旧契约。
- 规避方式：迁移完成前，将这 17 项视为未更新的契约测试，不据此判定当前 Web 功能回归；不要通过放宽业务断言来消除失败。
- 验证方式：FW-027 的 Web 全量回归记录了失败分布；其余新增 Web 行为由当前两层角色用例单独验证。
- 失效条件：五份测试按现行登录与角色契约更新，完整 Web 回归通过。
- 首次记录：`FW-027`

### StrictMode 重复执行自动开始审核的 effect

- 触发条件：Web React 19.2.5 开发模式启用 StrictMode，在详情组件的 effect 内自动发送非幂等的开始审核请求。
- 现象：打开待审核巡检后显示「审核中」，同时报「当前状态不允许执行该审核操作」。
- 根因：StrictMode 重复执行 effect，首次请求已改变巡检状态，第二次 start 被 API 判为 INVALID_STATE。
- 规避方式：用 ref 记录已发起 start 的巡检 ID，在同一次详情挂载期间阻止对同一巡检重复发送；不要为隐藏该问题而放宽服务端状态机。
- 验证方式：`528307e` 的 `tests/web/console.spec.ts` AC-03 记录修前 start 两次、修后一次且无冲突提示，既有 Web e2e 13/13；本次仅升迁文档，未重跑业务测试。
- 失效条件：详情不再通过 effect 自动开始审核，或开始审核契约改为幂等后重新核对。
- 首次记录：2026-11-02 修正提交 `528307e`（FW-008 引入，FW-016 前置审查发现）；2026-11-07 升迁。

### PostgreSQL 时间戳游标保留微秒

- 触发条件：PostgreSQL `timestamptz` 用作分页排序键，API 先解码成 JavaScript `Date` 再把时间写进 cursor。
- 现象：同一毫秒内的记录可能在后续页被跳过，因为 `Date` 仅保留毫秒精度。
- 根因：PostgreSQL 时间戳支持微秒，而 JavaScript `Date` 精度为毫秒；截断后 cursor 比真实排序值更早或与多条记录相同。
- 规避方式：生成 cursor 时在 SQL 侧将排序时间格式化为包含六位小数的 UTC 字符串；比较仍使用数据库时间戳，不经 `Date` 往返。
- 验证方式：`FW-011` 契约 e2e 插入三条同一微秒记录，跨两页验证无遗漏和重复，并在 `finally` 中删除测试行。
- 失效条件：驱动与 cursor 编码改为端到端保留 PostgreSQL 微秒精度，或分页排序键不再使用时间戳。
- 首次记录：`FW-011`

### Expo 真机扫码与主题

- 触发条件：Expo 57 在 Windows 以 localhost 模式启动，手机通过同一 Wi-Fi 的 Expo Go 扫码；或 gluestack Provider 同时用于原生与 react-native-web 0.21.2。
- 现象：真机无法加载且 Metro 无应用日志；Expo Web 报 Appearance.default.setColorScheme is not a function。
- 根因：回环监听地址无法被另一台设备访问；react-native-web 的 Appearance 只有读取与监听接口，没有原生主题设置方法。
- 规避方式：真机默认使用 LAN 并重启扫码；Provider 按平台设置主题，Web 使用已有根样式类，原生 system 映射为 RN 0.86.3 的 unspecified。不要用类型强转掩盖参数不匹配。
- 验证方式：Mobile 类型与 Android bundle 通过；用户确认真机首页与按钮通过。Expo Web 修复后浏览器交互尚未另行采集，不将静态检查当作浏览器验收。
- 失效条件：网络入口或 Appearance API 随依赖升级发生变化。
- 首次记录：`FW-001`

### Windows pnpm 包筛选

- 触发条件：Windows package script 用单引号包裹 pnpm filter。
- 现象：未匹配任何包，命令仍可能退出 0，应用没有构建。
- 根因：Windows 脚本的单引号没有按预期作为 shell 引号去除。
- 规避方式：使用不带单引号的包名筛选，例如 `@apps/*`，并检查实际包输出。
- 验证方式：修正后 shared、API、Web 与 Android bundle 均生成，命令不能仅看退出码。
- 失效条件：切换 shell 或 pnpm 参数解析行为变化。
- 首次记录：`FW-001`

### Expo 57 原生上传图片

- 触发条件：Expo SDK 57（`expo` 57.0.x、React Native 0.86.3）在 Android 原生端用 `FormData` 上传图片，文件部分按 React Native 的旧写法传 `{ uri, name, type }`；或者用 `typeof window` 区分 Web 和原生。
- 现象：上传抛出 `Unsupported FormDataPart implementation`，应用把它统一显示成"网络连接失败"；走错分支时，Expo 会警告 `Response.blob() is using React Native's Blob`，服务端拒绝这个请求。
- 根因：Expo 57 的 `expo/fetch` 不接受 React Native 专用的文件对象；原生环境里也有 `window`，`typeof window` 区分不了平台。
- 规避方式：原生端用 `expo-file-system` 的 `File` 对象作为上传部分，Web 端用 Blob，平台用 `Platform.OS === 'web'` 区分。上传异常在开发态打印原始错误，不要只显示通用提示。不要照搬 Expo 54 之前的 `{ uri, name, type }` 写法。
- 验证方式：Android 真机或模拟器上传照片，服务端收到文件；Expo Web 的 e2e 覆盖不到原生分支。
- 失效条件：Expo 恢复对 `{ uri, name, type }` 的支持，或者项目改用别的上传库。
- 首次记录：`FW-005`

### 同一 e2e 槽位的套件重置互相干扰

- 触发条件：API 测试、e2e 或界面套件使用相同 `FW_SLOT` 并发运行。
- 现象：同槽位 API 测试出现表缺失、401/500 和种子查询为空。
- 根因：测试初始化会清空并重建同一槽位的 schema、种子与存储；另一个套件仍在读取时被重置。
- 规避方式：单槽位各套件串行，前一个退出后再清理其监听进程、启动下一个；不同槽位的隔离见开发环境文档。
- 验证方式：FW-008 首轮 API 3/8；等待重叠套件退出并清端口后，未改代码串行重跑 8/8，其余业务套件全绿。
- 失效条件：测试设施不再共享可重置的槽位资源后。
- 首次记录：`FW-008`

### Mobile e2e 按文字定位，标题和 Tab 同名时歧义

- 触发条件：`tests/mobile/` 用 `getByText('今日待巡')` 这类文字定位，而页面标题和底部 Tab 文字相同（FW-008 改 Tabs 之后）。
- 现象：单独跑这条用例通过，整套跑时偶发严格模式报错（匹配到两个元素）。
- 根因：两个元素文字相同，是否同时出现在可访问性树里取决于渲染时机；不是产品 bug。
- 规避方式：按角色和名称定位，如 `getByRole('tab', { name: '今日待巡' })`；FW-010 已改 NB-002（`66172ac`）。写 spec 时不要一刀切"不改 tests/"：允许只改定位、不放宽断言，改动在证据里写明。
- 验证方式：`FW_SLOT=1 pnpm e2e:mobile` 整套连续跑两次都通过。
- 失效条件：Mobile 页面标题与 Tab 文字不再重复。

### 视觉改造撞到 Mobile E2E 的文字与结构依赖

- 触发条件：照样稿改 Mobile 页面的样式或文案（FW-049、本地分支 `ref/claude-mobile-attempt`），动手前没查 `tests/mobile/` 对这页的依赖。
- 现象：全量 Mobile E2E 一次红好几处：按门店名找不到元素、铃铛断言失败、入口按名称匹配到两个元素、高亮边框断言失败、标题断言失败。
- 根因：用例按这些定位或断言：门店名是独立文本节点并精确匹配；通知铃铛显示未读数字；管理首页入口的无障碍名称不能和表单字段同名（如「门店」「AI 审核标准」）；当前检查项高亮边框 2px；`today-resume-task` 高 48、宽不小于 44；`mobile-inspection.spec` 断言「状态：X」；登录页和管理首页的标题按旧文字定位。
- 规避方式：改页面前在 `tests/mobile/` 搜这页的可见文字、可访问名称、testID 和样式断言，列进 spec；不改可见文字、可访问名称和信息量，样稿要求改的单列给用户批，再照 FW-049 AC-07 改断言并记进 plan。铃铛去掉数字、入口与字段重名是信息和无障碍的退化，测试拦得对，不改测试。
- 验证方式：`python scripts/gate.py mobile-e2e` 全过。
- 失效条件：用例改为只按 testID 和角色定位、不断言样式值。
- 首次记录：`FW-049`

### 残留的开发进程让槽位套件卡在 bundle

- 触发条件：本机还有之前留下的 `vite preview`（3019）、开发 Metro（3020）或没经 `scripts/dev/proc.mjs` 起的槽位 Metro 在跑，同时运行带 `expo start --web --clear` 的界面套件（如 `pnpm e2e:demo-ui`）；Expo SDK 57。
- 现象：Playwright trace 显示 `GET /` 成功，`entry.bundle` 请求一直没有响应，180 秒超时，用例停在第一次导航。
- 根因：几个 Metro 共用 `apps/mobile` 的缓存和文件监听，`--clear` 在别的 Metro 还在用时清缓存；端口不冲突，所以端口检查发现不了。停掉残留进程后同一命令通过，未改代码。
- 规避方式：开跑界面套件前先 `node scripts/dev/proc.mjs status`，再查 3018～3020、31N0～31N2 无监听；有不是自己起的进程就停下告诉用户，不替用户杀。常驻进程只用 `proc.mjs` 起停。
- 验证方式：FW-016 停掉三个残留进程后，`FW_SLOT=3 pnpm e2e:demo-ui` 34 秒 1 passed。
- 失效条件：界面套件不再带 `--clear`，或各槽位 Metro 使用独立缓存目录。
- 首次记录：`FW-016`

### Radix 弹层的 Esc 走捕获阶段，行内展开抢不到

- 触发条件：把带自己 Esc 处理的行内组件（如 `InlineExpand`）放进 Radix Dialog / Sheet 内部；`@radix-ui/react-dialog` 1.1.15
- 现象：按 Esc 关掉的是整个弹层，而不是先收起行内展开区；在行内组件里 `stopPropagation()` 无效
- 根因：`@radix-ui/react-use-escape-keydown` 在 `document` 上注册 `keydown` 时用了 `{ capture: true }`（见 `node_modules/.pnpm/node_modules/@radix-ui/react-use-escape-keydown/dist/index.mjs`），捕获阶段早于 React 的冒泡 `onKeyDown`
- 规避方式：在弹层的 `onEscapeKeyDown` 里判断行内区是否展开，展开时 `event.preventDefault()` 并自行收起；不要指望行内组件的冒泡 handler 能先执行
- 验证方式：在弹层内展开行内区后按 Esc，断言弹层仍在、行内区已收起
- 失效条件：Radix 改用冒泡阶段监听，或行内组件不再放进弹层
- 首次记录：`FW-054`

### Radix Portal 逃出 CSS 作用域，弹层密度与字体回落

- 触发条件：用作用域类（如 `.fw-web-next`）承载密度/字体变量，同时用 Radix Dialog / Sheet / Tooltip 弹层
- 现象：页内控件 32px，弹层里同款按钮 36px；标题字体回落成旧字体
- 根因：Portal 把内容挂到 `document.body`，不再是作用域类的后代，自定义属性继承断链
- 规避方式：把作用域类补到 `Dialog.Content` 上（`Dialog.Portal` 的类型不接受 `className`，别往 Portal 上加）；不要改用 `Portal container` 指向作用域内节点——`container-type: inline-size` 的祖先会成为 fixed 后代的包含块，弹层定位会错
- 验证方式：量弹层内按钮的 computed height 与页内同款一致
- 失效条件：不再用作用域类承载密度，或 Radix 支持继承式 Portal
- 首次记录：`FW-054`

### 收起的 details 子元素仍返回布局矩形，视觉检查误判遮挡

- 触发条件：原生 `<details>` 收起态 + 按 `getBoundingClientRect` 判可见性的视觉检查脚本；Chrome 新版
- 现象：脚本把收起菜单里的按钮算成「可见文字」，报出与上方内容重叠
- 根因：新版 Chrome 用 content-visibility 跳过绘制，子元素计算样式仍是 `display:flex`、`visibility:visible`，且仍返回真实矩形
- 规避方式：给收起态补 `:not([open]) .menu { display: none }`
- 验证方式：视觉检查 overlap 计数归零，且展开态行为不变
- 失效条件：Chrome 改回 `display:none` 实现，或改用 `::details-content` 可查询状态
- 首次记录：`FW-054`

### pointerdown 里还焦点会吞掉这一次点击

- 触发条件：在 `document` 的 `pointerdown` 监听里关闭浮层并 `focus()` 回触发器
- 现象：这一次点击丢失（按钮 onClick 不触发）；页面还会滚到触发器位置
- 根因：`focus()` 默认滚动到目标，mousedown 与 mouseup 之间目标位移导致 click 不成立；且浏览器随后执行 mousedown 默认聚焦，会把刚设的焦点抢走
- 规避方式：`requestAnimationFrame(() => trigger.focus({ preventScroll: true }))`
- 验证方式：点外部后断言 `open=false` 且触发器 `toBeFocused`，并断言被点元素的 onClick 生效
- 失效条件：改用 `click` 阶段处理，或浏览器改变默认聚焦时序
- 首次记录：`FW-054`

### 演示取证用例 60 秒内连跑两次注册码被限流

- 触发条件：`tests/mobile/capture-rollout.spec.ts`（或其他走 `openDemo`/`createDemoOrg` 的用例）同一槽位 60 秒内连续运行两次
- 现象：`POST /auth/registration-code` 返回 429，用例在 `openDemo` 失败，页面断言一条都没跑
- 根因：`email-verification.ts` 对同一邮箱与用途 60 秒内只发一次码；演示组织邮箱固定，且邮件验证表不随用例清空
- 规避方式：两次运行间隔超过 60 秒再跑；失败先看是不是 429，不当页面回归处理
- 验证方式：间隔 65 秒后重跑同一用例通过
- 失效条件：演示组织邮箱改为每次运行带随机后缀，或 global-setup 清空邮件验证表
- 首次记录：`FW-056`
