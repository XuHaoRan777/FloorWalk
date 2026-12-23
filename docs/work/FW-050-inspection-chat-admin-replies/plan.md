# 巡检单聊天：商家管理员可回复 - 执行计划

> 规格：[`./spec.md`](./spec.md)

## 当前状态

- 工作单元状态：`verified`
- 归档状态：`archived`
- 当前任务：归档提交与推送
- 阻塞：无
- 下一步：无

本任务涉及 `packages/shared` 与 `apps/api`。仅改共享契约、API 消息权限和对应 API 测试，不改数据库结构；以现有跨商家、跨门店及未登录测试确认边界。

## 任务表

| ID | 任务 | 状态 | 交付的 AC 与证据 |
| --- | --- | --- | --- |
| T01 | 扩展共享契约和 API 创建消息权限，更新 `apps/api/src/tests/chat.test.ts` 与 `apps/api/src/tests/contract.e2e.test.ts`；保留读取和越权边界 | `done` | AC-01、AC-04、AC-06：仓库 API 测试 |
| T02 | 开启 Web 审核详情与通知目标详情中的管理员聊天发送入口，更新 `tests/web/chat.spec.ts` 与 `tests/web/console.spec.ts` | `done` | AC-02、AC-06：Web E2E |
| T03 | 开启 Mobile 管理员审核详情现有聊天面板发送，更新 `tests/mobile/chat.spec.ts` 中的管理员权限断言并验证管理员审核详情 | `done` | AC-03、AC-06：Mobile E2E 与方式 A 人工验收 |
| T04 | 验证管理员消息仍使用现有通知接收规则，并更新聊天规格与产品基线中的管理员可回复决定 | `done` | AC-05：API 聊天通知测试；文档 Promote |
| T05 | 最终代码审查：运行全量机器门后由未参与实现的上下文审查完整差异 | `done` | AC-01～AC-06：全量机器门与独立审查 |

## 证据

| 任务 | status | command | artifact | 备注 |
| --- | --- | --- | --- | --- |
| T01 | passed | `pnpm --filter @libs/shared build`；`FW_SLOT=1 pnpm --filter @apps/api test -- src/tests/chat.test.ts src/tests/contract.e2e.test.ts`；共享与 API typecheck | `apps/api/src/tests/chat.test.ts`、`apps/api/src/tests/contract.e2e.test.ts` | 18/18 API 测试通过，两个包类型检查通过。迭代中更新了旧管理员拒绝断言，并修复共享包旧构建产物和测试通知池生命周期。测试写入的消息与通知均在 afterAll 清理。 |
| T02 | passed | `FW_SLOT=3 pnpm exec playwright test --config=playwright.web.config.ts tests/web/chat.spec.ts tests/web/console.spec.ts`；Web typecheck 与定向 ESLint | `tests/web/chat.spec.ts`、`tests/web/console.spec.ts` | 两个被修改的聊天和审核详情用例通过，7 项中 5 项通过、2 项为 `scripts/e2e-gates.mjs` 已登记的退出登录超时基线失败。管理员可从审核详情和聊天通知目标回复；测试生成的消息和通知会清理。 |
| T03 | passed | `FW_SLOT=1 pnpm exec playwright test --config=playwright.mobile.config.ts tests/mobile/admin-review.spec.ts tests/mobile/chat.spec.ts`；Mobile typecheck、定向 ESLint 与 Prettier | `tests/mobile/admin-review.spec.ts`、`tests/mobile/chat.spec.ts` | 2/2 Expo Web E2E 通过，管理员审核详情可见输入和图片选择入口并成功发送文字；fixture 清理聊天消息和通知。该 E2E 不替代 Android 原生图片选择路径验收。 |
| T04 | passed | `FW_SLOT=1 pnpm --filter @apps/api test -- src/tests/chat.test.ts`；`pnpm --filter @apps/api typecheck`；`python scripts/validate_docs.py` | `apps/api/src/tests/chat.test.ts`、`docs/specs/chat.md`、`docs/specs/inspection.md`、`docs/context/product.md` | 3/3 API 聊天测试通过。管理员发送后的 `chat_message` 通知接收人集合与现有规则一致，载荷仍只有 `inspectionId`。规格与产品基线已记录管理员可回复且读取范围不扩大。 |
| T05 | passed | `python scripts/gate.py`；独立 Subagent 审查，读取 `docs/howto/final-review.md`、本单元 spec/plan 与完整差异 | `docs/work/FW-050-inspection-chat-admin-replies/plan.md` | 6 个机器门全部通过，代码指纹 `378feb77db72df92`。八个失败域及 AC-01～AC-06 均未发现阻塞性 finding。审查指出方式 A 仍需用户在 Web、Mobile 审核详情确认回复，并在 Android 原生环境验证图片选择。 |
| T05 | passed | `python scripts/gate.py` | `docs/work/FW-050-inspection-chat-admin-replies/plan.md` | 回修后的当前代码上 6 个机器门全部通过，记录由本次运行生成。 |
| 人工验收 | passed | 用户确认：“现在能显示了，归档提交推送” | `docs/work/FW-050-inspection-chat-admin-replies/plan.md` | 用户确认方式 A 整单通过，并授权归档提交与推送。 |

## 交接

- 和讨论时不一样的：回修统一 Mobile 通知页和审核详情的聊天视图，保留详情内原有嵌入位置；本地签名图片链接会替换为当前设备可访问的 API 主机。
- 需要你测的：Web 管理员与店长分别从聊天通知进入并发送文字；Mobile 管理员从聊天通知进入并发送文字；Android 原生店长打开一条历史聊天图片确认可见，并实际选择和发送一张图片。Expo Web E2E 不替代 Android 原生图片验收。

## 回修

| 日期 | 用户原话 | 状态 | 改动或去向 | 提交 |
| --- | --- | --- | --- | --- |
| 2026-11-29 | 店长端看不到聊天记录的图片。 | 做了 | Mobile 将本地 `/storage/` 签名 URL 的协议、主机和端口统一为当前 API origin，云存储链接保持原地址；聊天图片视图使用明确尺寸，覆盖 Android 内部主机、LAN 主机和 HTTPS 默认端口。 | `98808f4`、`5b1b368`、`642273c` |
| 2026-11-29 | 管理员从移动端登录后，从通知进入巡检聊天页面无法发送消息，网页端可以。 | 做了 | Mobile 通知聊天路由与审核详情共用同一 `ChatPanel` 发送能力；补充管理员从通知进入后发送成功的 E2E。 | `98808f4` |
| 2026-11-29 | 店长登录web端后无法发送消息。 | 做了 | Web 聊天面板不再按审核权限隐藏发送入口；补充店长从聊天通知目标回复的 E2E。服务端读取范围校验保持不变。 | `98808f4` |
| 2026-11-29 | 别搞麻烦了，巡检聊天页面不是应该只有一个么？ | 做了 | 移除 Mobile 聊天的 legacy 第二套视图，通知聊天、任务、记录、审核详情统一由 `ChatPanel` 渲染，入口仍可嵌入原页面或以全屏方式打开。 | `98808f4` |

## 决策与偏差

- 2026-11-29：用户决定“A 管理员也能回复”，推翻 FW-028 确认的管理员只读规则。原因是两层角色下演示数据每店仅有一名店长，店长被打回后缺少与管理员沟通的回复通道。
- 开单核对：通知服务当前会通知除发送人外的同商家管理员和巡检单所属门店店长，管理员发送时可通知本店店长；因此不扩展通知规则。
- Backlog 顺序要求为放在“Mobile 视觉按 Figma 唯一来源重做”之前；本单元获批后从待开单元转为当前工作。
