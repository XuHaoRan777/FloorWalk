# 巡检单聊天

代码（归档时再生成）：`apps/api/src/controllers/chat.controller.ts`、`apps/web/src/components/console/chat-panel.tsx`、`apps/mobile/app/(authenticated)/chat/[id].tsx`、`apps/mobile/components/mobile/chat-panel.tsx`、`apps/mobile/components/mobile/chat-panel.styles.ts`、`apps/mobile/components/mobile/chat-composer.tsx`、`apps/mobile/components/mobile/chat-message-row.tsx`，两端客户端在各自的 `lib/api/chat.ts`。

## 权限与入口

聊天挂在 Mobile 任务详情、Mobile 记录详情和 Web 审核详情。有权读取巡检单的用户可以读聊天；本店店长和商家管理员都可以发送，管理员的发送范围不超过其现有巡检单读取权限。Web 与 Mobile 管理员审核详情均开放现有聊天面板的发送入口。今日待巡主卡提供「巡检沟通」入口，按任务关联巡检单打开对应聊天。巡检结束后仍可以聊天。角色和门店访问边界见[巡检主链](inspection.md#契约与权限)。

## 轮询与分页

打开面板读取最近 50 条，按消息序号升序展示作者名、角色、时间、文字和图片；时间固定按 `zh-CN`、`Asia/Shanghai` 显示为「11月24日 15:20」的形式，不随设备语言和时区变化。有更早消息时显示「加载更早」，使用 `before` 获取上一页并插入顶部，保持当前消息的滚动位置；没有更早消息时隐藏按钮。

面板可见且页面聚焦时，每 2 秒使用 `after` 拉取增量消息，追加到底部，保留已显示的消息与图片。Web 标签隐藏、Mobile App 转后台或页面失焦时停止轮询，恢复时立即补拉再继续轮询。发送响应不推进接收游标，避免交错发送时漏掉对方消息。

## 发送与错误

可发送 1～1000 字文字、单独图片或图文。Web 选择文件，Mobile 使用系统相册；只接受 jpeg/png，单张不超过 10 MB，非法类型或超限在前端提示且不发送。发送中按钮禁用，成功后清空输入；失败保留内容并显示中文提示，可重试。

图片使用签名链接；加载失败时为该消息重取一次签名地址。网络和接口错误显示中文提示；轮询断网时保持单一错误提示，恢复后自动补拉。会话失效显示中文提示并返回登录页。

## 没有的

没有实时推送、已读未读、编辑或删除消息。新消息会产生站内通知，接收规则见[站内通知](notifications.md)。

## 数据契约（归档时再生成）

| 入口 | 当前契约 | 代码（归档时再生成） |
| --- | --- | --- |
| 聊天 API | GET/POST 巡检单消息、消息图片签名；消息 `seq` 为字符串，分页 `before`/`after` 互斥 | [共享契约](../../packages/shared/src/contract/index.ts)、[控制器](../../apps/api/src/controllers/chat.controller.ts) |
| 图片与存储 | `chat_messages` 及图片字段约束、签名和读取 | [数据结构](inspection.md#数据结构)、[schema](../../apps/api/src/db/schema.ts) |
| Web 面板 | 列表、分页、轮询、管理员与店长发送 | [面板](../../apps/web/src/components/console/chat-panel.tsx)、[客户端](../../apps/web/src/lib/api/chat.ts) |
| Mobile 面板 | 今日任务、任务详情与记录详情入口；系统相册、页面焦点与 AppState、列表与发送 | [聊天路由](<../../apps/mobile/app/(authenticated)/chat/[id].tsx>)、[今日页沟通入口](../../apps/mobile/components/mobile/today-chat-entry.ts)、[面板](../../apps/mobile/components/mobile/chat-panel.tsx)、[样式](../../apps/mobile/components/mobile/chat-panel.styles.ts)、[输入区](../../apps/mobile/components/mobile/chat-composer.tsx)、[消息行](../../apps/mobile/components/mobile/chat-message-row.tsx)、[客户端](../../apps/mobile/lib/api/chat.ts) |

## 修订记录

| 日期 | 用户或调用方可观察的变化 |
| --- | --- |
| 2026-10-29 | 巡检单聊天支持分页、前台增量轮询、文字与相册图片发送、错误重试及总部只读；Android 模拟器与 Web 往返通过。 |
| 2026-11-11 | FW-028 确认两层角色下店长可发送聊天、商家管理员只读；聊天入口覆盖任务详情与历史记录详情。 |
| 2026-11-29 | 商家管理员可在已有读取权限的巡检单聊天中回复；不扩大读取范围。 |
| 2026-12-02 | FW-053 在店长今日待巡任务主卡增加「巡检沟通」入口，打开该任务关联的聊天页。 |
| 2026-12-03 | 聊天消息时间固定按中文和北京时间显示，不随设备语言和时区变化。 |
