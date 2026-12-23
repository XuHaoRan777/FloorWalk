import { expect, type APIRequestContext, type Browser } from '@playwright/test';
import { apiBase } from './admin-fixtures';
import {
  DemoClock,
  assignSchedules,
  createDemoOrg,
  dailyWindows,
  demoSites,
  earlyWindows,
  json,
  managerSession,
  photo,
  send,
  type DemoContext,
  type DemoIds,
} from './demo-screenshot-data';

type TodayTask = {
  id: string;
  name: string;
  status: string;
  score: number | null;
  site: { code: string };
};
type Today = {
  date: string;
  tasks: TodayTask[];
  summary: { expected: number; completed: number; overdue: number };
};
type ReviewItem = { id: string; position: number; result: string; aiReviewStatus: string | null };
type Review = { id: string; decidedAt: string | null; items: ReviewItem[] };
type Detail = { inspectionId: string | null; items: { id: string; position: number }[] };

export const itemPhotos: Record<string, string[]> = {
  门面: ['storefront-1.jpg'],
  消防通道: ['fire-2.jpg'],
  设备开机: ['checkout-2.jpg'],
  货架补货: ['shelf-1.jpg'],
  冷柜陈列: ['cooler-1.jpg', 'cooler-2.jpg'],
  门封: ['cooler-2.jpg'],
  仓储通道: ['storage-2.jpg'],
  清洁警示: ['floor-wet-2.jpg'],
  洗手台清洁: ['restroom-1.jpg'],
  顾客通道: ['floor-1.jpg'],
  洗手台: ['restroom-1.jpg'],
  湿滑地面提示: ['floor-wet-2.jpg'],
  门头招牌: ['storefront-2.jpg'],
  入口清洁: ['storefront-1.jpg'],
  备货陈列: ['shelf-1.jpg'],
  消防设备: ['fire-2.jpg'],
  电源关闭: ['checkout-2.jpg'],
  门窗锁闭: ['storefront-1.jpg'],
  垃圾清运: ['interior-2.jpg'],
};

const windowsFor = (code: string) => (code === 'QH-002' ? earlyWindows : dailyWindows);
const itemTitle = (code: string, window: string, position: number) => {
  const plan = windowsFor(code).find((entry) => entry.name === window);
  if (!plan) throw new Error(`${code} 没有时窗 ${window}`);
  const template = demoTemplateItems[plan.template];
  return template[position - 1];
};
const demoTemplateItems: Record<string, string[]> = {
  开店与安全巡查: ['门面', '消防通道', '设备开机'],
  货架与冷柜巡查: ['货架补货', '冷柜陈列', '门封'],
  午间运营: ['货架补货', '仓储通道', '清洁警示', '洗手台清洁'],
  环境卫生: ['顾客通道', '洗手台', '湿滑地面提示'],
  门店形象: ['门头招牌', '入口清洁'],
  仓储与备货: ['仓储通道', '备货陈列'],
  闭店检查: ['消防设备', '电源关闭', '门窗锁闭', '垃圾清运'],
};

export async function upload(
  request: APIRequestContext,
  taskId: string,
  code: string,
  window: string,
  position: number,
  self: 'pass' | 'fail' = 'pass',
) {
  const files = itemPhotos[itemTitle(code, window, position)];
  const form = new FormData();
  form.append('selfAssessment', self);
  for (const name of files) {
    const shot = await photo(name);
    form.append('files', new Blob([shot.buffer], { type: 'image/jpeg' }), name);
  }
  const response = await request.post(
    `${apiBase}/tasks/${taskId}/items/${position}/uploads`,
    { multipart: form },
  );
  expect(response.status(), `上传 ${code} ${window} #${position}`).toBe(201);
}

export async function uploadAll(
  request: APIRequestContext,
  taskId: string,
  code: string,
  window: string,
  failing: number[] = [],
) {
  const plan = windowsFor(code).find((entry) => entry.name === window)!;
  const titles = demoTemplateItems[plan.template];
  for (const [index] of titles.entries())
    await upload(request, taskId, code, window, index + 1, failing.includes(index + 1) ? 'fail' : 'pass');
}

export async function tasksToday(demo: DemoContext) {
  const today = await json<Today>(demo.request, '/dashboard/today');
  const map = new Map<string, TodayTask>();
  for (const task of today.tasks) map.set(`${task.site.code}|${task.name}`, task);
  return { today, map };
}

export async function decide(
  demo: DemoContext,
  taskId: string,
  itemId: string,
  result: 'pass' | 'fail' | 'rework',
  reason?: string,
) {
  await send(
    demo.request,
    'post',
    `/tasks/${taskId}/items/${itemId}/decision`,
    result === 'rework' ? { result, reason } : { result },
    201,
  );
}

export async function itemIds(request: APIRequestContext, taskId: string) {
  const detail = await json<Detail>(request, `/inspector/tasks/${taskId}`);
  return detail.items;
}

export async function waitItem(demo: DemoContext, taskId: string, position: number, result: string) {
  await expect
    .poll(
      async () => {
        const review = await json<Review>(demo.request, `/tasks/${taskId}/review`);
        return review.items.find((item) => item.position === position)?.result;
      },
      { timeout: 40_000, intervals: [400] },
    )
    .toBe(result);
}

export async function waitReviewed(demo: DemoContext, taskId: string) {
  await expect
    .poll(
      async () => {
        const review = await json<Review>(demo.request, `/tasks/${taskId}/review`);
        return review.items.filter((item) => item.result === 'pending').length;
      },
      { timeout: 40_000, intervals: [400] },
    )
    .toBe(0);
}

// Retries back off on the demo clock, so it has to keep moving while we wait.
export async function waitManual(clock: DemoClock, demo: DemoContext, taskId: string, itemId: string) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const review = await json<Review>(demo.request, `/tasks/${taskId}/review`);
    if (review.items.find((item) => item.id === itemId)?.aiReviewStatus === 'manual') return;
    await clock.advance(2000);
    await new Promise((resolve) => setTimeout(resolve, 350));
  }
  throw new Error(`检查项 ${itemId} 未转人工。`);
}

export async function chat(request: APIRequestContext, inspectionId: string, text: string) {
  const response = await request.post(`${apiBase}/inspections/${inspectionId}/messages`, {
    multipart: { text },
  });
  expect(response.status()).toBe(201);
}

export async function readAll(request: APIRequestContext) {
  await send(request, 'post', '/me/notifications/read-all', undefined, 204);
}

export async function unread(request: APIRequestContext) {
  return (await json<{ count: number }>(request, '/me/notifications/unread-count')).count;
}

type Notification = { id: string; type: string; createdAt: string; payload: Record<string, unknown> };
export async function notifications(request: APIRequestContext) {
  const found: Notification[] = [];
  let after: string | null = null;
  for (let page = 0; page < 40; page += 1) {
    const route = after ? `/me/notifications?after=${after}` : '/me/notifications';
    const body: { notifications: Notification[]; nextCursor: string | null } = await json(request, route);
    found.push(...body.notifications);
    if (!body.nextCursor) break;
    after = body.nextCursor;
  }
  return found;
}

export async function markRead(request: APIRequestContext, id: string) {
  await send(request, 'post', `/me/notifications/${id}/read`, undefined, 204);
}

export type ManagerSessions = Record<string, { context: { close: () => Promise<void> }; request: APIRequestContext }>;

export async function openDemo(
  browser: Browser,
  suffix = '',
  anchor: { day: string; time: string; second: number } = { day: '2026-11-01', time: '00:00', second: 1 },
) {
  const demo = await createDemoOrg(browser, suffix);
  const clock = new DemoClock(demo.request);
  await clock.at(anchor.day, anchor.time, anchor.second);
  const managers: ManagerSessions = {};
  for (const site of demoSites) managers[site.code] = await managerSession(browser, site.code, suffix);
  await assignSchedules(demo);
  return { demo, clock, managers };
}

const mergedSlots = [...new Set([...dailyWindows, ...earlyWindows].map((w) => `${w.startsAt}|${w.endsAt}`))].sort();

async function resolveAiDisabled(demo: DemoContext, taskId: string, count: number) {
  const review = await json<Review>(demo.request, `/tasks/${taskId}/review`);
  for (const item of review.items.slice(0, count))
    if (item.result === 'pending') await decide(demo, taskId, item.id, 'pass');
}

export async function runHistory(
  demo: DemoContext,
  clock: DemoClock,
  managers: ManagerSessions,
  days: string[],
  mode: 'plain' | 'varied',
) {
  for (const day of days) {
    await clock.at(day, '00:05', 0);
    await clock.tick(demo.orgId);
    const { map } = await tasksToday(demo);
    // 历史日大部分任务正常上传并判定；隔日留一个只传一项的任务形成逾期，
    // 并让三个时窗各有一项不合格，使看板完成率与平均分落在演示量级。
    const sparse = mode === 'varied' && Number(day.slice(-2)) % 2 === 0;
    for (const slot of mergedSlots) {
      const [startsAt, endsAt] = slot.split('|');
      const settled: string[] = [];
      for (const [index, site] of demoSites.entries()) {
        const plan = windowsFor(site.code);
        const position = plan.findIndex((entry) => entry.startsAt === startsAt);
        if (position < 0) continue;
        const window = plan[position];
        const task = map.get(`${site.code}|${window.name}`);
        if (!task) throw new Error(`缺少 ${day} ${site.code} ${window.name}`);
        await clock.at(day, startsAt, 10 + index * 2);
        const request = managers[site.code].request;
        if (sparse && position === plan.length - 1) {
          await upload(request, task.id, site.code, window.name, 1);
          continue;
        }
        const failing = mode === 'varied' && position >= 3 && position <= 5 ? [1] : [];
        await uploadAll(request, task.id, site.code, window.name, failing);
        if (window.template === '门店形象') await resolveAiDisabled(demo, task.id, 2);
        else settled.push(task.id);
      }
      for (const taskId of settled) await waitReviewed(demo, taskId);
      await clock.at(day, endsAt, 5);
      await clock.tick(demo.orgId);
    }
  }
}

export type DemoDayResult = {
  ids: DemoIds;
  variants: {
    notStarted: string;
    overdueEmpty: string;
    rework: string;
    decided: string;
  };
};

export async function runDemoDay(
  demo: DemoContext,
  clock: DemoClock,
  managers: ManagerSessions,
  day: string,
  variant?: { demo: DemoContext; managers: ManagerSessions },
): Promise<DemoDayResult> {
  // The deactivate variant shares one process clock, so it runs as a second
  // organization on the same timeline instead of a second pass over the day.
  const runVariant = async (time: string, second: number, action: () => Promise<void>) => {
    if (!variant) return;
    await clock.at(day, time, second);
    await action();
  };
  await clock.at(day, '00:05', 0);
  await clock.tick(demo.orgId);
  const { map } = await tasksToday(demo);
  const task = (code: string, name: string) => {
    const found = map.get(`${code}|${name}`);
    if (!found) throw new Error(`缺少 ${code} ${name}`);
    return found;
  };
  const A = managers['QH-001'].request;
  const B = managers['QH-002'].request;
  const C = managers['QH-003'].request;
  const openA = task('QH-001', '开店检查');
  const openB = task('QH-002', '开店检查');
  const openC = task('QH-003', '开店检查');
  const shelfA = task('QH-001', '上午货架巡检');
  const shelfC = task('QH-003', '上午货架巡检');
  const frontB = task('QH-002', '门面陈列检查');
  const restockB = task('QH-002', '货架补货巡检');
  const noonA = task('QH-001', '午间运营巡检');
  const noonB = task('QH-002', '午间运营巡检');
  const cleanA = task('QH-001', '客区清洁巡检');
  const cleanB = task('QH-002', '客区清洁巡检');
  const cleanC = task('QH-003', '客区清洁巡检');
  const coolA = task('QH-001', '下午冷柜巡检');
  const coolB = task('QH-002', '下午冷柜巡检');
  const coolC = task('QH-003', '下午冷柜巡检');

  await clock.at(day, '07:35', 0);
  await uploadAll(A, openA.id, 'QH-001', '开店检查');
  await clock.at(day, '07:36', 0);
  await uploadAll(B, openB.id, 'QH-002', '开店检查');
  await clock.at(day, '07:41', 0);
  await uploadAll(C, openC.id, 'QH-003', '开店检查', [2]);
  await runVariant('07:45', 0, async () => {
    const { map } = await tasksToday(variant!.demo);
    for (const [index, code] of ['QH-001', 'QH-002', 'QH-003'].entries()) {
      if (index > 0) await clock.at(day, '07:45', index * 10);
      const task = map.get(`${code}|开店检查`)!;
      await uploadAll(variant!.managers[code].request, task.id, code, '开店检查');
    }
  });
  await clock.at(day, '07:50', 0);
  await waitReviewed(demo, openC.id);
  await clock.at(day, '08:00', 5);
  await clock.tick(demo.orgId);

  await clock.at(day, '08:35', 0);
  await uploadAll(B, frontB.id, 'QH-002', '门面陈列检查');
  await clock.at(day, '08:40', 0);
  await resolveAiDisabled(demo, frontB.id, 2);
  await clock.at(day, '09:00', 5);
  await clock.tick(demo.orgId);

  await clock.at(day, '09:10', 0);
  await uploadAll(A, shelfA.id, 'QH-001', '上午货架巡检');
  await clock.at(day, '09:12', 0);
  await uploadAll(C, shelfC.id, 'QH-003', '上午货架巡检');
  await runVariant('09:14', 0, async () => {
    const { map } = await tasksToday(variant!.demo);
    for (const [index, code] of ['QH-001', 'QH-003'].entries()) {
      if (index > 0) await clock.at(day, '09:16', 0);
      const task = map.get(`${code}|上午货架巡检`)!;
      await uploadAll(variant!.managers[code].request, task.id, code, '上午货架巡检');
    }
  });
  await clock.at(day, '09:20', 0);
  await waitReviewed(demo, shelfA.id);
  await waitReviewed(demo, shelfC.id);
  await clock.at(day, '09:30', 5);
  await clock.tick(demo.orgId);

  await runVariant('09:31', 0, async () => {
    await clock.tick(variant!.demo.orgId);
  });
  await runVariant('10:00', 0, async () => {
    await send(variant!.demo.request, 'patch', `/admin/sites/${variant!.demo.siteIds['QH-003']}`, { active: false });
  });
  await runVariant('10:01', 0, async () => {
    await clock.tick(variant!.demo.orgId);
  });
  await clock.at(day, '10:05', 0);
  await uploadAll(B, restockB.id, 'QH-002', '货架补货巡检');
  await clock.at(day, '10:20', 0);
  await waitReviewed(demo, restockB.id);
  await clock.at(day, '10:30', 5);
  await clock.tick(demo.orgId);

  await clock.at(day, '11:40', 0);
  await uploadAll(A, noonA.id, 'QH-001', '午间运营巡检');
  await clock.at(day, '11:47', 0);
  await uploadAll(B, noonB.id, 'QH-002', '午间运营巡检', [4]);
  await clock.at(day, '12:00', 0);
  await waitReviewed(demo, noonA.id);
  await waitReviewed(demo, noonB.id);
  const noonBItems = (await json<Review>(demo.request, `/tasks/${noonB.id}/review`)).items;
  await clock.at(day, '12:20', 0);
  await decide(demo, noonB.id, noonBItems[0].id, 'fail');
  await clock.at(day, '12:35', 0);
  await decide(demo, noonB.id, noonBItems[1].id, 'fail');
  await clock.at(day, '13:00', 5);
  await clock.tick(demo.orgId);

  await clock.at(day, '13:05', 0);
  await upload(A, cleanA.id, 'QH-001', '客区清洁巡检', 1);
  await clock.at(day, '13:06', 0);
  await upload(B, cleanB.id, 'QH-002', '客区清洁巡检', 1);
  await clock.at(day, '13:07', 0);
  await upload(C, cleanC.id, 'QH-003', '客区清洁巡检', 1);
  const reworkReason =
    '顾客通道地面有积水反光，照片里看不清警示牌是否已经摆到位，请补一张能同时拍到通道全貌和警示牌的照片，确认地面无积水后再提交。';
  await clock.at(day, '13:10', 0);
  for (const clean of [cleanA, cleanB, cleanC]) {
    const items = (await json<Review>(demo.request, `/tasks/${clean.id}/review`)).items;
    await decide(demo, clean.id, items[0].id, 'rework', reworkReason);
  }
  await clock.at(day, '13:15', 0);
  await upload(A, cleanA.id, 'QH-001', '客区清洁巡检', 2);
  await clock.at(day, '13:15', 20);
  await upload(B, cleanB.id, 'QH-002', '客区清洁巡检', 2);
  await clock.at(day, '13:15', 40);
  await upload(C, cleanC.id, 'QH-003', '客区清洁巡检', 2);
  const noonBInspection = (await json<Detail>(B, `/inspector/tasks/${noonB.id}`)).inspectionId!;
  await clock.at(day, '13:17', 0);
  await readAll(B);
  await clock.at(day, '13:18', 0);
  await chat(demo.request, noonBInspection, '午间这几项我按现场情况判了，麻烦照判定结果整改。');

  await clock.at(day, '13:25', 0);
  await upload(A, cleanA.id, 'QH-001', '客区清洁巡检', 1);
  await clock.at(day, '13:26', 0);
  await upload(B, cleanB.id, 'QH-002', '客区清洁巡检', 1);
  await clock.at(day, '13:27', 0);
  await upload(C, cleanC.id, 'QH-003', '客区清洁巡检', 1);
  await clock.at(day, '13:40', 0);
  for (const clean of [cleanA, cleanB, cleanC]) await waitItem(demo, clean.id, 1, 'pass');
  await clock.at(day, '13:59', 0);
  await readAll(A);
  await clock.at(day, '14:00', 0);
  await readAll(demo.request);
  await clock.at(day, '14:00', 5);
  await clock.tick(demo.orgId);

  await clock.at(day, '14:35', 0);
  await upload(A, coolA.id, 'QH-001', '下午冷柜巡检', 1);
  // 门封先传：三项全传会被判为已提交，留货架补货空着才是进行中。
  await clock.at(day, '14:40', 30);
  await upload(B, coolB.id, 'QH-002', '下午冷柜巡检', 3);
  const coolAInspection = (await json<Detail>(A, `/inspector/tasks/${coolA.id}`)).inspectionId!;
  await clock.at(day, '14:42', 0);
  await chat(A, coolAInspection, '冷柜第二层饮料已经补齐，我先提交正面照片。');
  await clock.at(day, '14:45', 0);
  await upload(C, coolC.id, 'QH-003', '下午冷柜巡检', 1);
  await clock.at(day, '14:47', 0);
  await chat(A, coolAInspection, '门封边缘有水汽，我清理后再补拍一张。');

  const coolBItems = await itemIds(B, coolB.id);
  await clock.at(day, '14:51', 0);
  await send(demo.request, 'post', '/testing/ai-failure', { itemIds: [coolBItems[1].id] });
  await clock.at(day, '14:52', 0);
  await upload(B, coolB.id, 'QH-002', '下午冷柜巡检', 2);
  await waitManual(clock, demo, coolB.id, coolBItems[1].id);
  await clock.at(day, '15:00', 5);
  await clock.tick(demo.orgId);

  await clock.at(day, '15:04', 0);
  await waitReviewed(demo, coolB.id).catch(() => undefined);
  await decide(demo, coolB.id, coolBItems[2].id, 'rework', '门封照片反光，看不清密封条是否破损');
  const coolAItems = await itemIds(A, coolA.id);
  await clock.at(day, '15:05', 20);
  await send(demo.request, 'post', '/testing/ai-failure', { itemIds: [coolAItems[1].id] });
  await clock.at(day, '15:05', 30);
  await upload(A, coolA.id, 'QH-001', '下午冷柜巡检', 2);
  await waitManual(clock, demo, coolA.id, coolAItems[1].id);

  await clock.at(day, '15:12', 0);
  const adminInbox = await notifications(demo.request);
  const coolChat = adminInbox
    .filter((n) => n.type === 'chat_message' && n.payload.inspectionId === coolAInspection)
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
  await markRead(demo.request, coolChat[0].id);
  const manualB = adminInbox.find(
    (n) => n.type === 'manual_review_needed' && n.payload.taskId === coolB.id,
  );
  await markRead(demo.request, manualB!.id);
  const managerBInbox = await notifications(B);
  const cleanDecidedB = managerBInbox.find(
    (n) => n.type === 'inspection_decided' && n.payload.taskId === cleanB.id,
  );
  await markRead(B, cleanDecidedB!.id);
  const overriddenB = managerBInbox.find(
    (n) => n.type === 'inspection_overridden' && n.payload.taskId === coolB.id,
  );
  if (overriddenB) await markRead(B, overriddenB.id);
  await clock.at(day, '15:19', 0);
  await readAll(C);
  await clock.at(day, '15:20', 0);
  await chat(demo.request, coolAInspection, '收到，请补一张清理后的门封照片。');
  await runVariant('15:20', 30, async () => {
    await clock.tick(variant!.demo.orgId);
    const { today } = await tasksToday(variant!.demo);
    const nanhu = today.tasks.filter((task) => task.site.code === 'QH-003');
    expect(nanhu.length, '南湖停用后保留 2 个任务').toBe(2);
    expect(nanhu.filter((task) => task.status === 'submitted').length).toBe(2);
    expect(nanhu.filter((task) => task.status === 'overdue').length).toBe(0);
    console.log('停用变体自校验通过：南湖 2/2、逾期 0');
  });

  const shelfAInspection = (await json<Detail>(A, `/inspector/tasks/${shelfA.id}`)).inspectionId!;
  return {
    ids: {
      todayTaskId: coolA.id,
      managerRecordId: shelfAInspection,
      chatInspectionId: coolAInspection,
      reviewTaskId: noonB.id,
    },
    variants: {
      notStarted: task('QH-001', '备货巡检').id,
      overdueEmpty: task('QH-003', '午间运营巡检').id,
      rework: coolB.id,
      decided: shelfA.id,
    },
  };
}

export async function checkDemoDay(demo: DemoContext, managers: ManagerSessions) {
  const { today } = await tasksToday(demo);
  const queue = await json<Review[]>(demo.request, '/review/tasks');
  const manual = queue.filter((entry) =>
    entry.items.some((item) => item.result === 'pending' && item.aiReviewStatus === 'manual'),
  );
  const shanghaiDay = (value: string) =>
    new Date(Date.parse(value) + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const decidedToday = queue.filter(
    (entry) => entry.decidedAt !== null && shanghaiDay(entry.decidedAt) === today.date,
  );
  type RecordsPage = {
    items: { taskDate: string; name: string }[];
    nextCursor: string | null;
  };
  const managerRequest = managers['QH-001'].request;
  const firstPage = await json<RecordsPage>(managerRequest, '/inspector/inspections?limit=10');
  const firstDays = firstPage.items.map((item) => item.taskDate);
  expect(firstDays.filter((day) => day === today.date), '记录首页今日 5 条').toHaveLength(5);
  expect(firstDays.filter((day) => day === '2026-11-23'), '记录首页 11-23 最晚 5 条').toHaveLength(5);
  expect(firstPage.items.slice(5).map((item) => item.name), '11-23 最晚 5 条按时窗倒序').toEqual([
    '闭店检查',
    '备货巡检',
    '下午冷柜巡检',
    '客区清洁巡检',
    '午间运营巡检',
  ]);
  const seenDays = new Set(firstDays);
  let cursor = firstPage.nextCursor;
  for (let page = 0; page < 20 && cursor; page += 1) {
    const next = await json<RecordsPage>(
      managerRequest,
      `/inspector/inspections?limit=50&cursor=${encodeURIComponent(cursor)}`,
    );
    for (const item of next.items) seenDays.add(item.taskDate);
    cursor = next.nextCursor;
  }
  const missing = Array.from({ length: 24 }, (_, index) => `2026-11-${String(index + 1).padStart(2, '0')}`)
    .filter((day) => !seenDays.has(day));
  expect(missing, '历史自 11-01 每日有记录').toEqual([]);
  const counts = {
    expected: today.summary.expected,
    completed: today.summary.completed,
    overdue: today.summary.overdue,
    manual: manual.length,
    decidedToday: decidedToday.length,
    admin: await unread(demo.request),
    QH001: await unread(managers['QH-001'].request),
    QH002: await unread(managers['QH-002'].request),
    QH003: await unread(managers['QH-003'].request),
  };
  console.log('演示日自校验', JSON.stringify(counts));
  const extra = today.tasks.find(
    (task) => task.site.code === 'QH-003' && task.name === '午间运营巡检',
  );
  console.log('南湖午间今日行', JSON.stringify(extra));
  const extraRow = queue.find((entry) => entry.id === extra?.id) as
    | (Review & { name?: string; templateName?: string; submittedAt?: string | null })
    | undefined;
  console.log(
    '南湖午间队列行',
    `${extraRow?.name} · ${extraRow?.templateName} · ${extraRow?.score} 分 · 判定于 ${extraRow?.decidedAt} · 提交于 ${extraRow?.submittedAt}`,
  );
  const linInbox = await notifications(managers['QH-003'].request);
  console.log(
    '林嘉言该任务通知',
    JSON.stringify(linInbox.filter((n) => n.payload.taskId === extra?.id)),
  );
  for (const period of ['week', 'month']) {
    const board = await json<{ overall: unknown; sites: { site: { code: string }; metrics: unknown }[] }>(
      demo.request,
      `/dashboard/period?period=${period}`,
    );
    console.log(`看板 ${period} 合计`, JSON.stringify(board.overall));
    console.log(
      `看板 ${period} 南湖`,
      JSON.stringify(board.sites.find((entry) => entry.site.code === 'QH-003')?.metrics),
    );
  }
  return counts;
}
