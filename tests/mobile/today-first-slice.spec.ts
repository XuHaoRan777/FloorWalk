import { expect, test, type Page } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { apiBase } from './admin-fixtures';
import { setDemoRole, type DemoRole } from './demo-screenshot-data';
import { openDemo, runDemoDay } from './demo-day-script';

// T03 首片取证：店长今日待巡 7 帧 × 390/360，与帧并排（裁去帧顶 48px 安全区），
// 并跑 visual-check「三 实现页」（标准 844 视口）。数据用 FW-052 --data demo 管线。
const widths = [390, 360] as const;
const output = path.resolve('.visual/step5');
const frameDir = path.resolve('.visual/step4/source');
const SAFE_AREA = 48;

type Mode = 'real' | 'all-done' | 'overdue' | 'empty' | 'loading' | 'error';
const frames: {
  id: string;
  node: string;
  role: DemoRole;
  suffix?: string;
  height: number;
  mode: Mode;
  ready: (page: Page) => ReturnType<Page['locator']>;
}[] = [
  { id: 'typical', node: '509-793', role: 'QH-001', height: 1098, mode: 'real', ready: (p) => p.getByTestId('today-progress') },
  { id: 'all-done', node: '510-511', role: 'QH-001', height: 1025, mode: 'all-done', ready: (p) => p.getByText('今日巡检已全部完成') },
  { id: 'empty', node: '510-585', role: 'QH-001', height: 844, mode: 'empty', ready: (p) => p.getByText('今天没有巡检任务。') },
  { id: 'overdue', node: '510-631', role: 'QH-001', height: 1098, mode: 'overdue', ready: (p) => p.getByTestId('today-progress') },
  { id: 'rework', node: '510-972', role: 'QH-002', height: 1144, mode: 'real', ready: (p) => p.getByTestId('today-progress') },
  { id: 'loading', node: '510-1313', role: 'QH-001', height: 844, mode: 'loading', ready: (p) => p.getByText('正在读取今日安排') },
  { id: 'error', node: '510-1371', role: 'QH-001', height: 844, mode: 'error', ready: (p) => p.getByText('今日巡检任务读取失败') },
];

async function settle(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}

// today 首请偶发网络失败会落到错误态；可加载态遇错误态点「重试」再等，最多 4 次。
async function gotoTodayLoaded(page: Page, ready: ReturnType<Page['locator']>) {
  for (let attempt = 0; attempt < 6; attempt++) {
    await page.goto('/today', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    const retry = page.getByRole('button', { name: '重试', exact: true });
    await expect(ready.or(retry)).toBeVisible({ timeout: 60_000 });
    if (await ready.isVisible().catch(() => false)) return;
    await retry.click();
    await expect(ready.or(retry)).toBeVisible({ timeout: 60_000 });
    if (await ready.isVisible().catch(() => false)) return;
    await page.waitForTimeout(2000);
  }
  throw new Error('today 多次重试仍未加载');
}

test('首片今日待巡 7 帧双视口并排', async ({ page, browser }) => {
  test.skip(process.env.FW_TODAY_FIRST_SLICE !== '1', '仅在首片取证模式运行。');
  test.setTimeout(20 * 60_000);
  await mkdir(output, { recursive: true });

  const main = await openDemo(browser);
  await runDemoDay(main.demo, main.clock, main.managers, '2026-11-24');
  // 钉客户端时钟到演示日：空/加载/失败态无 tasks[].taskDate，品牌行日期回落设备时钟。
  await page.clock.setFixedTime(new Date('2026-11-24T15:20:00+08:00'));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);

  const check = await readFile(path.resolve('scripts/dev/visual-check-page.js'), 'utf8');
  const palette = JSON.parse(
    await readFile(path.resolve('scripts/dev/figma-variables.json'), 'utf8'),
  ).variables
    .map((v: { resolved: unknown }) => v.resolved)
    .filter((v: unknown): v is string => typeof v === 'string' && v.startsWith('#'))
    .map((v: string) => v.toUpperCase());
  const checkScript = check
    .replace('headingFont: null', 'headingFont: /WenKai|文楷/i')
    .replace('headingMinWeight: 600', 'headingMinWeight: 500')
    .replace('minTouch: 0', 'minTouch: 44')
    .replace('palette: null', `palette: ${JSON.stringify([...new Set(palette)])}`);

  const composite = await browser.newPage();
  const reports: unknown[] = [];
  const shots: unknown[] = [];
  page.on('response', (r) => { if (r.url().includes('/inspector/today')) console.log('TODAY_RESP', r.status(), r.url()); });
  page.on('console', (m) => { if (m.text().includes('FloorWalk API')) console.log('PAGE_LOG', m.text().slice(0, 200)); });
  try {
    for (const width of widths) {
      for (const frame of frames) {
        await setDemoRole(page, frame.role, frame.suffix ?? '');
        await page.waitForURL(/\/today/, { timeout: 60_000 });
        await page.unroute('**/api/inspector/today');
        if (frame.mode === 'all-done') {
          const real = await (await page.request.get(`${apiBase}/inspector/today`)).json();
          await page.route('**/api/inspector/today', (route) =>
            route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...real, tasks: real.tasks.map((t: { status: string }) => ({ ...t, status: 'submitted' })) }) }),
          );
        } else if (frame.mode === 'overdue') {
          const real = await (await page.request.get(`${apiBase}/inspector/today`)).json();
          await page.route('**/api/inspector/today', (route) =>
            route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...real, tasks: real.tasks.map((t: { status: string }) => t.status === 'in_progress' ? { ...t, status: 'submitted' } : t) }) }),
          );
        } else if (frame.mode === 'empty') {
          const real = await (await page.request.get(`${apiBase}/inspector/today`)).json();
          await page.route('**/api/inspector/today', (route) =>
            route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...real, tasks: [] }) }),
          );
        } else if (frame.mode === 'loading') {
          await page.route('**/api/inspector/today', () => new Promise<void>(() => {}));
        } else if (frame.mode === 'error') {
          await page.route('**/api/inspector/today', (route) =>
            route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ code: 'INTERNAL', message: '读取失败' }) }),
          );
        }
        await page.setViewportSize({ width, height: frame.height - SAFE_AREA });
        if (frame.mode === 'loading' || frame.mode === 'error') {
          await page.goto('/today');
          await expect(frame.ready(page)).toBeVisible({ timeout: 60_000 });
        } else {
          await gotoTodayLoaded(page, frame.ready(page));
        }
        if (frame.id === 'typical' || frame.id === 'rework') {
          await expect(page.getByTestId('today-chat-entry')).toBeVisible({ timeout: 30_000 });
        }
        if (frame.id === 'rework') {
          // 等打回副行（list-info 异步取任务详情）落定再截。
          await expect(page.getByText(/待重拍/).first()).toBeVisible({ timeout: 30_000 });
        }
        await settle(page);
        const implPath = path.join(output, `today-${frame.id}-${width}.png`);
        await page.screenshot({ path: implPath });
        const frameBuf = await readFile(path.join(frameDir, `${frame.node}.png`));
        const implBuf = await readFile(implPath);
        const croppedH = frame.height - SAFE_AREA;
        await composite.setViewportSize({ width: width + 40, height: 800 });
        await composite.setContent(
          '<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;display:flex;flex-direction:column;align-items:flex-start;font:13px sans-serif}header{height:24px;background:#eee;padding:3px 8px}img{display:block}</style>' +
          `<section><header>Figma ${frame.node.replace('-', ':')}（裁顶 ${SAFE_AREA}px 安全区）</header><div style="height:${croppedH}px;overflow:hidden"><img src="data:image/png;base64,${frameBuf.toString('base64')}" style="margin-top:-${SAFE_AREA}px"></div></section>` +
          `<section><header>实现 · ${frame.id} · ${width}</header><img src="data:image/png;base64,${implBuf.toString('base64')}"></section>`,
        );
        await composite.screenshot({ path: path.join(output, `compare-today-${frame.id}-${width}.png`), fullPage: true });
        if (frame.mode !== 'real') await page.unroute('**/api/inspector/today');
        shots.push({ id: frame.id, width, route: page.url(), height: frame.height - SAFE_AREA });
      }
      // visual-check：标准 844 视口，真实典型态，每档一次（帧循环后 API 已稳定）。
      await page.unroute('**/api/inspector/today');
      await setDemoRole(page, 'QH-001');
      await page.waitForTimeout(2000);
      await page.setViewportSize({ width, height: 844 });
      await gotoTodayLoaded(page, page.getByTestId('today-progress'));
      await settle(page);
      reports.push({ width, result: await page.evaluate(checkScript) });
    }
  } finally {
    await composite.close();
  }
  await writeFile(path.join(output, 'visual-check-today.json'), JSON.stringify(reports, null, 2));
  await writeFile(path.join(output, 'today-shots.json'), JSON.stringify(shots, null, 2));
  console.log('visual-check-today', JSON.stringify(reports));
});
