import { expect, test, type Page } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { apiBase } from './admin-fixtures';
import {
  createDashboardFixture,
  dashboardPassword,
} from './dashboard-fixtures';

// 底栏取证：底栏由路由 tabBar 渲染，不造 stub props，从真实页面截。
// 店长四 Tab 与管理员四 Tab 各选中一次，与 Figma 组件集 211:4 的对应变体并排。
const widths = [390, 360] as const;
const height = 844;
const output = path.resolve('.visual/step5');
const states = [
  { id: 'manager-today', role: 'manager', route: '/today', figma: '211-2', tab: '今日待巡' },
  { id: 'manager-records', role: 'manager', route: '/records', figma: '379-3155', tab: '记录' },
  { id: 'manager-notifications', role: 'manager', route: '/notifications', figma: '379-3178', tab: '通知' },
  { id: 'manager-profile', role: 'manager', route: '/profile', figma: '379-3201', tab: '我的' },
  { id: 'admin-today', role: 'admin', route: '/admin/today', figma: '211-3', tab: '今日视图' },
  { id: 'admin-review', role: 'admin', route: '/admin/review', figma: '379-3224', tab: '审核队列' },
  { id: 'admin-management', role: 'admin', route: '/admin', figma: '379-3250', tab: '管理配置' },
  { id: 'admin-profile', role: 'admin', route: '/admin/profile', figma: '379-3276', tab: '个人资料' },
] as const;

async function settle(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}

test('底栏八个选中态与 Figma 211:4 并排', async ({ page, browser }) => {
  test.skip(process.env.FW_BOTTOM_BAR_EVIDENCE !== '1', '仅在底栏取证模式运行。');
  test.setTimeout(5 * 60_000);
  await mkdir(output, { recursive: true });
  const check = await readFile(path.resolve('scripts/dev/visual-check-page.js'), 'utf8');
  const palette = JSON.parse(
    await readFile(path.resolve('scripts/dev/figma-variables.json'), 'utf8'),
  ).variables
    .map((v: { resolved: unknown }) => v.resolved)
    .filter((v: unknown): v is string => typeof v === 'string' && v.startsWith('#'))
    .map((v: string) => v.toUpperCase());
  const script = check
    .replace('headingFont: null', 'headingFont: /WenKai|文楷/i')
    .replace('headingMinWeight: 600', 'headingMinWeight: 500')
    .replace('minTouch: 0', 'minTouch: 44')
    .replace('palette: null', `palette: ${JSON.stringify([...new Set(palette)])}`);
  const reports: unknown[] = [];
  const composite = await browser.newPage();
  const fixture = await createDashboardFixture(page, apiBase);
  try {
    await fixture.pool.query(
      'UPDATE floorwalk.users SET must_change_password = false WHERE org_id = $1',
      [fixture.orgId],
    );
    let activeRole = '';
    for (const width of widths) {
      await page.setViewportSize({ width, height });
      activeRole = '';
      for (const state of states) {
        if (activeRole !== state.role) {
          await page.request.delete(`${apiBase}/auth/session`).catch(() => undefined);
          await page.goto('/');
          await expect(page.getByLabel('登录名', { exact: true })).toBeVisible({ timeout: 60_000 });
          await page
            .getByLabel('登录名', { exact: true })
            .fill(state.role === 'admin' ? fixture.email : fixture.managerLogin);
          await page.getByLabel('密码', { exact: true }).fill(dashboardPassword);
          const loginResponse = page.waitForResponse(
            (response) =>
              response.url().endsWith('/api/auth/session') &&
              response.request().method() === 'POST',
          );
          await page.getByTestId('login-button').click();
          expect((await loginResponse).status()).toBe(201);
          activeRole = state.role;
        }
        await page.goto(state.route, { waitUntil: 'domcontentloaded' });
        // tablist 是底栏内层容器，外层才带 1px 顶边框与白底；截外层。
        const bar = page.getByRole('tablist').locator('..');
        await expect(bar).toBeVisible({ timeout: 60_000 });
        await expect(page.getByRole('tab', { name: state.tab, exact: true })).toHaveAttribute(
          'aria-selected',
          'true',
          { timeout: 30_000 },
        );
        await settle(page);
        // 底栏实测：选中态的文字色、字重、图标胶囊与 Tab 尺寸，用于逐项对稿。
        const barProbe = await page.evaluate(() => {
          const tab = Array.from(document.querySelectorAll('[role="tab"]')).find(
            (t) => t.getAttribute('aria-selected') === 'true',
          );
          if (!tab) return null;
          const box = tab.getBoundingClientRect();
          const leaves = Array.from(tab.querySelectorAll('*')).filter((e) => e.children.length === 0);
          const labels = leaves
            .filter((e) => (e.textContent || '').trim())
            .map((e) => {
              const cs = getComputedStyle(e);
              return { text: (e.textContent || '').trim(), color: cs.color, weight: cs.fontWeight, size: cs.fontSize };
            });
          const fills = Array.from(tab.querySelectorAll('*'))
            .map((e) => {
              const cs = getComputedStyle(e);
              const r = e.getBoundingClientRect();
              return { tag: e.tagName.toLowerCase(), bg: cs.backgroundColor, w: Math.round(r.width), h: Math.round(r.height), radius: cs.borderTopLeftRadius };
            })
            .filter((b) => b.w > 0 && b.h > 0)
            .slice(0, 10);
          const item = tab.parentElement ? tab.parentElement.getBoundingClientRect() : null;
          return { name: tab.getAttribute('aria-label'), w: Math.round(box.width), h: Math.round(box.height), item: item ? { w: Math.round(item.width), h: Math.round(item.height) } : null, labels, fills };
        });
        reports.push({ width, state: state.id, route: state.route, result: await page.evaluate(script), barProbe });
        const shot = path.join(output, `bar-${state.id}-${width}.png`);
        await bar.screenshot({ path: shot });
        const reference = path.join(output, 'figma', `${state.figma}.png`);
        const images: Buffer[] = [];
        const labels: string[] = [];
        try {
          images.push(await readFile(reference));
          labels.push(`Figma ${state.figma.replace('-', ':')}`);
        } catch {
          labels.push('Figma（缺图）');
        }
        images.push(await readFile(shot));
        labels.push(`实现 · ${state.route} · ${width}`);
        const cols = images.map(
          (img, i) =>
            '<section><header>' + labels[i] + '</header><img src="data:image/png;base64,' +
            img.toString('base64') + '"></section>',
        );
        await composite.setViewportSize({ width: 900, height: 400 });
        await composite.setContent(
          '<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;display:flex;flex-direction:column;align-items:flex-start;font:13px sans-serif}header{height:24px;background:#eee;padding:3px 8px}img{display:block}</style>' +
            cols.join(''),
        );
        await composite.screenshot({
          path: path.join(output, `compare-bar-${state.id}-${width}.png`),
          fullPage: true,
        });
      }
    }
  } finally {
    await composite.close();
    await fixture.cleanup();
  }
  await writeFile(
    path.join(output, 'visual-check-bottom-bar.json'),
    JSON.stringify(reports, null, 2),
  );
  const summary = reports.map((r) => {
    const { width, state, result } = r as { width: number; state: string; result: Record<string, unknown> };
    return { width, state, hScroll: result.hScroll, offPalette: result.offPalette, smallTouch: result.smallTouch };
  });
  console.log('visual-check-bottom-bar', JSON.stringify(summary));
});
