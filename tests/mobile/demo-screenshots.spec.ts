import { expect, test, type Page } from '@playwright/test';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  assertDemoRole,
  send,
  setDemoRole,
  type DemoRole,
} from './demo-screenshot-data';
import {
  checkDemoDay,
  openDemo,
  runDemoDay,
  runHistory,
  type DemoDayResult,
} from './demo-day-script';

type Screen = {
  id: string;
  role: DemoRole;
  route: string;
  heading: string;
  ready: (page: Page) => ReturnType<Page['locator']>;
  sample?: string;
  suffix?: string;
  prepare?: () => Promise<void>;
};
const byId = (id: string | RegExp) => (page: Page) => page.getByTestId(id).first();
const text = (label: string) => (page: Page) => page.getByText(label, { exact: true }).first();
const manager: DemoRole = 'QH-001';
const admin: DemoRole = 'admin';

function typicalScreens(ids: DemoDayResult): Screen[] {
  const { ids: key, variants } = ids;
  return [
    { id: 'manager-today', role: manager, route: '/today', heading: '今日待巡', ready: byId('today-progress'), sample: '01-manager-today' },
    { id: 'manager-capture', role: manager, route: `/inspection/${key.todayTaskId}`, heading: '任务详情', ready: byId('task-item-1'), sample: '02-manager-capture' },
    { id: 'manager-capture-not-started', role: manager, route: `/inspection/${variants.notStarted}`, heading: '任务详情', ready: byId('task-item-1') },
    { id: 'manager-capture-decided', role: manager, route: `/inspection/${variants.decided}`, heading: '任务详情', ready: byId('task-item-1') },
    { id: 'manager-capture-rework', role: 'QH-002', route: `/inspection/${variants.rework}`, heading: '任务详情', ready: byId('task-item-1') },
    { id: 'manager-capture-overdue', role: 'QH-003', route: `/inspection/${variants.overdueEmpty}`, heading: '任务详情', ready: byId('task-item-1') },
    { id: 'manager-records', role: manager, route: '/records', heading: '巡检记录', ready: byId(/^record-row-/) },
    { id: 'manager-record-detail', role: manager, route: `/records/${key.managerRecordId}`, heading: '巡检记录', ready: byId('record-detail-summary') },
    { id: 'manager-chat', role: manager, route: `/chat/${key.chatInspectionId}`, heading: '巡检聊天', ready: byId(/^chat-message-[0-9a-f-]{36}$/) },
    { id: 'manager-notifications', role: manager, route: '/notifications', heading: '通知', ready: (p) => p.getByTestId(/^notification-section-/).or(p.getByText('暂无未读通知', { exact: true })).first() },
    { id: 'manager-profile', role: manager, route: '/profile', heading: '我的', ready: text('点击下方选项更换头像') },
    { id: 'admin-today', role: admin, route: '/admin/today', heading: '今日门店', ready: byId('admin-today-summary'), sample: '03-admin-today' },
    { id: 'admin-review-queue', role: admin, route: '/admin/review', heading: '审核', ready: text('今天已判定') },
    { id: 'admin-review-detail', role: admin, route: `/admin/review/${key.reviewTaskId}?returnTo=review`, heading: '审核详情', ready: byId('review-summary'), sample: '04-admin-review' },
    { id: 'admin-dashboard', role: admin, route: '/admin/dashboard', heading: '总部看板', ready: (p) => p.getByTestId('admin-dashboard-sites').or(p.getByTestId('admin-dashboard-summary')).first() },
    { id: 'admin-notifications', role: admin, route: '/admin/notifications', heading: '通知', ready: byId('notification-inbox') },
    { id: 'admin-profile', role: admin, route: '/admin/profile', heading: '我的', ready: byId('profile-edit') },
    { id: 'admin-management-home', role: admin, route: '/admin', heading: '管理', ready: byId('admin-entry-accounts') },
    { id: 'admin-accounts', role: admin, route: '/admin/accounts', heading: '店长账号', ready: byId(/^account-[0-9a-f-]{36}$/) },
    { id: 'admin-sites', role: admin, route: '/admin/sites', heading: '门店目录', ready: byId(/^site-[0-9a-f-]{36}$/) },
    { id: 'admin-templates', role: admin, route: '/admin/templates', heading: '巡检模板', ready: byId(/^template-[0-9a-f-]{36}$/) },
    { id: 'admin-standards', role: admin, route: '/admin/ai-standards', heading: 'AI 审核标准', ready: byId(/^standard-[0-9a-f-]{36}$/) },
    { id: 'admin-schedules', role: admin, route: '/admin/schedules', heading: '每日巡检时窗', ready: byId(/^schedule-[0-9a-f-]{36}$/) },
    { id: 'admin-site-schedules', role: admin, route: '/admin/site-schedules', heading: '门店日程', ready: byId(/^site-schedule-/) },
    { id: 'auth-change-password', role: manager, route: '/change-password', heading: '修改密码', ready: (p) => p.getByLabel('当前密码', { exact: true }) },
    { id: 'auth-login', role: 'public', route: '/', heading: '登录', ready: byId('login-button') },
    { id: 'auth-forgot', role: 'public', route: '/forgot-password', heading: '找回密码', ready: byId('recovery-email') },
  ];
}

function buildVariantScreens(clearPlan: () => Promise<void>): Screen[] {
  return [
    { id: 'admin-today-deactivated', role: admin, suffix: '+v', route: '/admin/today', heading: '今日门店', ready: byId('admin-today-summary') },
    { id: 'admin-dashboard-deactivated', role: admin, suffix: '+v', route: '/admin/dashboard', heading: '总部看板', ready: (p) => p.getByTestId('admin-dashboard-sites').or(p.getByTestId('admin-dashboard-summary')).first() },
    { id: 'admin-site-schedules-deactivated', role: admin, suffix: '+v', route: '/admin/site-schedules', heading: '门店日程', ready: (p) => p.getByText(/已停用/).first() },
    { id: 'admin-site-schedules-unassigned', role: admin, suffix: '+v', route: '/admin/site-schedules', heading: '门店日程', ready: (p) => p.getByText(/未选用方案/).first(), prepare: clearPlan },
  ];
}

const widths = [390, 360] as const;
const height = 844;

async function settle(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(Array.from(document.images, (image) => image.decode().catch(() => undefined)));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

async function layout(page: Page) {
  return page.evaluate(() => ({
    viewport: innerWidth,
    scrollWidth: Math.max(document.body.scrollWidth, document.documentElement.scrollWidth),
    horizontalScrollers: Array.from(document.querySelectorAll<HTMLElement>('*'))
      .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowX))
      .map((el) => ({ element: el.getAttribute('data-testid') || el.tagName, width: el.clientWidth, scrollWidth: el.scrollWidth })),
    clippedText: Array.from(document.querySelectorAll<HTMLElement>('[dir="auto"]'))
      .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX === 'hidden')
      .map((el) => el.textContent?.trim())
      .filter(Boolean),
  }));
}

async function comparison(
  page: Page,
  images: Buffer[],
  labels: string[],
  columns: number[],
  file: string,
) {
  await page.setViewportSize({
    width: columns.reduce((total, width) => total + width, 0),
    height: height + 32,
  });
  const panels = images.map((image, index) =>
    '<section><header>' + labels[index] + '</header><img src="data:image/png;base64,' + image.toString('base64') + '"></section>');
  await page.setContent('<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;display:flex;font:14px sans-serif}header{height:32px;background:#eee;padding:6px 10px}img{display:block}</style>' + panels.join(''));
  await settle(page);
  await page.screenshot({ path: file });
}

test('典型一天演示数据与双视口截图', async ({ page, browser, baseURL }) => {
  test.skip(process.env.FW_SCREENSHOT_MODE !== 'demo', '仅在演示截图模式运行。');
  test.setTimeout(40 * 60_000);
  const output = path.resolve(process.env.FW_SCREENSHOT_OUTPUT!);
  const directories = widths.flatMap((width) => ['reference-' + width, 'raw-' + width]);
  for (const dir of directories) await mkdir(path.join(output, dir), { recursive: true });
  const report = path.join(output, 'capture-report.json');
  await rm(report, { force: true });

  const main = await openDemo(browser);
  const historyDays = Array.from({ length: 22 }, (_, index) => `2026-11-${String(index + 1).padStart(2, '0')}`);
  await runHistory(main.demo, main.clock, main.managers, historyDays, 'varied');
  console.log('历史 11-01～11-22 已造');
  await runHistory(main.demo, main.clock, main.managers, ['2026-11-23'], 'plain');
  console.log('历史 11-23 已造');
  const variant = await openDemo(browser, '+v', { day: '2026-11-24', time: '00:00', second: 10 });
  const built = await runDemoDay(main.demo, main.clock, main.managers, '2026-11-24', variant);
  const counts = await checkDemoDay(main.demo, main.managers);

  const reference = await browser.newPage();
  const composite = await browser.newPage();
  const visualRoot = path.resolve('.visual');
  await reference.route('**/*', async (request) => {
    const url = new URL(request.request().url());
    const file = path.resolve(visualRoot, '.' + decodeURIComponent(url.pathname));
    if (url.origin !== 'http://sample.test' || !file.startsWith(visualRoot + path.sep)) return request.abort();
    await request.fulfill({ path: file });
  });
  const results: unknown[] = [];
  const screens = [
    ...typicalScreens(built),
    ...buildVariantScreens(async () => {
      await main.clock.at('2026-11-24', '15:25', 0);
      await send(variant.demo.request, 'put', '/admin/site-schedules', {
        siteIds: [variant.demo.siteIds['QH-003']],
        scheduleId: null,
      });
      await main.clock.tick(variant.demo.orgId);
    }),
  ];
  let activeRole: string | undefined;
  try {
    for (const screen of screens) {
      const shots: unknown[] = [];
      const session = screen.suffix ? '+v' : '';
      try {
        if (screen.prepare) await screen.prepare();
        const identity = screen.role + session;
        if (identity !== activeRole) {
          await setDemoRole(page, screen.role, session);
          activeRole = identity;
        }
        const images: Buffer[] = [];
        const labels: string[] = [];
        const columns: number[] = [];
        for (const width of widths) {
          await page.setViewportSize({ width, height });
          if (screen.sample && width === 390) {
            await reference.setViewportSize({ width, height });
            await reference.goto('http://sample.test/samples/r2/B/' + screen.sample + '.html');
            await expect(reference.locator('.phone-shell')).toBeVisible();
            await settle(reference);
            const broken = await reference.evaluate(() =>
              Array.from(document.images).filter((image) => !image.naturalWidth).map((image) => image.getAttribute('src')));
            expect(broken, '样稿图片加载失败').toEqual([]);
            images.push(await reference.screenshot({ path: path.join(output, 'reference-' + width, screen.id + '.png') }));
            labels.push('样稿 · 390');
            columns.push(width);
          }
          await page.goto(screen.route);
          // FW-056 T02b：拍照页可见标题改为任务名（FW-053 裁决 #7），heading 可访问名仍「任务详情」，故也认可访问名。
          await expect(
            page.getByText(screen.heading, { exact: true }).or(page.getByRole('heading', { name: screen.heading, exact: true })).first(),
          ).toBeVisible({ timeout: 20_000 });
          await expect(screen.ready(page)).toBeVisible({ timeout: 20_000 });
          await expect(page.getByText('正在加载页面数据…', { exact: true })).toHaveCount(0);
          await expect(page.getByRole('button', { name: '重试', exact: true })).toHaveCount(0);
          await settle(page);
          await expect(page).toHaveURL(new URL(screen.route, baseURL).href);
          await assertDemoRole(page, screen.role, session);
          images.push(await page.screenshot({ path: path.join(output, 'raw-' + width, screen.id + '.png'), fullPage: true }));
          labels.push('实页 · ' + width);
          columns.push(width);
          shots.push({ url: page.url(), role: screen.role, width, ...(await layout(page)) });
        }
        await comparison(composite, images, labels, columns, path.join(output, screen.id + '.png'));
        results.push({ id: screen.id, route: screen.route, shots, covered: true });
        console.log('已覆盖', screen.id);
      } catch (error) {
        const reason = error instanceof Error ? error.message.split('Call log:')[0].trim() : String(error);
        results.push({ id: screen.id, route: screen.route, shots, covered: false, reason });
        console.log('未覆盖', screen.id, reason);
      }
      await writeFile(report, JSON.stringify({ counts, results }, null, 2));
    }
  } finally {
    await reference.close();
    await composite.close();
  }
  expect(
    (results as { id: string; covered: boolean }[]).filter((entry) => !entry.covered).map((entry) => entry.id),
    '未覆盖的页面见 capture-report.json',
  ).toEqual([]);
  expect(counts, 'AC-04 自校验').toEqual({
    expected: 21,
    completed: 9,
    overdue: 4,
    manual: 2,
    decidedToday: 13,
    admin: 5,
    QH001: 2,
    QH002: 2,
    QH003: 0,
  });
});
