import { expect, test, type Page } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loginAdmin } from './admin-fixtures';

// 组件对照页取证：与 Figma 总览帧同视口并排，并跑 visual-check「三 实现页」。
const widths =
  process.env.FW_COMPONENT_GALLERY_ALL_WIDTHS === '1'
    ? ([390, 360] as const)
    : ([390] as const);
const height = 844;
// FW-056 起各单元把截图写进本单元 evidence/（不入库）；不设时沿用 FW-053 的 .visual/step5。
const output = path.resolve(process.env.FW_COMPONENT_GALLERY_OUT ?? '.visual/step5');
// 本单元组件的 Figma 参照从本机 Figma 导出图裁出，放在输出目录下的 figma/。
const unitFigma = path.join(output, 'figma');
const apiBase = `http://127.0.0.1:${3100 + Number(process.env.FW_SLOT) * 10}/api`;
const inspectorLoginName = 'inspector@northbean.example';
const inspectorPassword = 'northbean-demo';
const sections = [
  { id: 'button', figma: '25-18', pageInstance: '739-320' },
  { id: 'text-link', figma: '188-2', pageInstance: '186-2' },
  { id: 'back-row', figma: '173-12', pageInstance: '739-340' },
  { id: 'page-heading', figma: '208-3', pageInstance: '740-542' },
  { id: 'input-field', figma: '234-4', pageInstance: '739-310' },
  { id: 'selector', figma: '251-22', additionalFigma: ['251-11'] },
  { id: 'switch', figma: '255-14' },
  { id: 'checkbox', figma: '247-18' },
  { id: 'status-tag', figma: '509-summary-tags' },
  { id: 'status-tag-library', figma: '170-10' },
  { id: 'brand-row-manager', figma: '509-794' },
  { id: 'brand-row-admin', figma: '205-2' },
  { id: 'task-row', figma: '509-task-rows' },
  { id: 'error-state', figma: '254-6' },
  { id: 'loading-inline', figma: '253-5' },
  { id: 'loading-skeleton', figma: '253-9' },
  { id: 'empty-state', figma: '510-empty-state' },
  { id: 'entry-row', figma: '509-entry-row' },
  { id: 'compact-task-row', figma: '559-20' },
  { id: 'progress-bar', figma: '509-progress' },
  { id: 'photo-card', figma: '210-6', reference: 'photo-card' },
  { id: 'criteria-row', figma: '239-328', reference: 'criteria-row' },
  { id: 'assessment-options', figma: '694-85', reference: 'assessment-options' },
  { id: 'action-bar', figma: '230-2', reference: 'action-bar' },
  { id: 'list-card', figma: '178-165', reference: 'list-card' },
  { id: 'score-badge', figma: '184-4', reference: 'score-badge' },
  { id: 'chat-bubble', figma: '248-27', reference: 'chat-bubble' },
  { id: 'avatar', figma: '249-30', reference: 'avatar' },
  { id: 'confirm-dialog', figma: '250-17', reference: 'confirm-dialog' },
];

async function settle(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}

test('组件对照页与 Figma 总览帧并排', async ({ page, browser }) => {
  test.skip(process.env.FW_COMPONENT_GALLERY !== '1', '仅在组件对照取证模式运行。');
  test.setTimeout(5 * 60_000);
  await mkdir(output, { recursive: true });
  const check = await readFile(path.resolve('scripts/dev/visual-check-page.js'), 'utf8');
  const palette = JSON.parse(
    await readFile(path.resolve('scripts/dev/figma-variables.json'), 'utf8'),
  ).variables
    .map((v: { resolved: unknown }) => v.resolved)
    .filter((v: unknown): v is string => typeof v === 'string' && v.startsWith('#'))
    .map((v: string) => v.toUpperCase());
  const reports: unknown[] = [];
  const composite = await browser.newPage();
  try {
    for (const width of widths) {
      await page.setViewportSize({ width, height });
      await page.goto('/dev-components');
      await expect(page.getByTestId('component-gallery')).toBeVisible({ timeout: 60_000 });
      await settle(page);
      const script = check
        .replace('headingFont: null', 'headingFont: /WenKai|文楷/i')
    .replace('headingMinWeight: 600', 'headingMinWeight: 500')
        .replace('minTouch: 0', 'minTouch: 44')
        .replace('palette: null', `palette: ${JSON.stringify([...new Set(palette)])}`);
      const result = await page.evaluate(script);
      // 逐态核对胶囊底色：首片汇总标签（默认变体）与任务行 plain 胶囊，读渲染出的 backgroundColor。
      const pillColors = await page.evaluate(() => {
        const hexOf = (c: string) => {
          const m = c.match(/rgba?\((\d+), (\d+), (\d+)/);
          return m ? '#' + [m[1], m[2], m[3]].map((v) => (+v).toString(16).padStart(2, '0')).join('') : null;
        };
        const wanted = ['已完成', '逾期', '进行中', '未开始', '已完成 3', '进行中 1', '逾期 1', '未开始 2'];
        const out: { section: string; text: string; bg: string | null }[] = [];
        for (const sec of ['gallery-status-tag', 'gallery-task-row']) {
          const root = document.querySelector('[data-testid="' + sec + '"]');
          if (!root) continue;
          for (const el of Array.from(root.querySelectorAll('*'))) {
            const t = (el.textContent || '').trim();
            if (!wanted.includes(t)) continue;
            let p: Element | null = el;
            let bg: string | null = null;
            while (p && p !== root) {
              const h = hexOf(getComputedStyle(p).backgroundColor);
              if (h) { bg = h; break; }
              p = p.parentElement;
            }
            if (bg && !out.some((o) => o.section === sec && o.text === t)) out.push({ section: sec, text: t, bg });
          }
        }
        return out;
      });
      const expectedPill: Record<string, string> = {
        '已完成': '#f6ffed', '已完成 3': '#f6ffed',
        '进行中': '#e6f4ff', '进行中 1': '#e6f4ff',
        '逾期': '#fff1f0', '逾期 1': '#fff1f0',
        '未开始': '#f5f5f5', '未开始 2': '#f5f5f5',
      };
      for (const pc of pillColors) {
        expect(pc.bg, `${pc.section} ${pc.text} 胶囊底色`).toBe(expectedPill[pc.text]);
      }
      expect(pillColors.length).toBeGreaterThanOrEqual(8);
      // offPalette 只给颜色和一段文字，定位不到元素；补一份元素路径，便于判断是组件色还是容器底色。
      const offPaletteElements = await page.evaluate((allowed: string[]) => {
        const hexOf = (c: string) => {
          const m = c.match(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/);
          if (!m || m[4] === '0') return null;
          return '#' + [m[1], m[2], m[3]].map((v) => (+v).toString(16).padStart(2, '0')).join('').toUpperCase();
        };
        const out: { hex: string; path: string }[] = [];
        for (const el of Array.from(document.body.querySelectorAll('*'))) {
          const s = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) continue;
          if (r.width <= 1 || r.height <= 1) continue;
          const hex = hexOf(s.backgroundColor);
          if (!hex || allowed.includes(hex)) continue;
          const chain: string[] = [];
          for (let p: Element | null = el; p && chain.length < 4; p = p.parentElement) {
            const id = p.id ? '#' + p.id : '';
            const tid = p.getAttribute('data-testid');
            const cls = typeof p.className === 'string' && p.className ? '.' + p.className.trim().split(/\s+/).slice(0, 3).join('.') : '';
            chain.push(p.tagName.toLowerCase() + id + (tid ? '[' + tid + ']' : '') + cls);
          }
          out.push({ hex, path: chain.join(' < ') });
        }
        return out;
      }, [...new Set(palette)]);
      reports.push({ width, result, offPaletteElements, pillColors });
      for (const section of sections) {
        const shot = path.join(output, `gallery-${section.id}-${width}.png`);
        // 首屏以下的分节先滚进视口再截，避免 ScrollView 未绘制的内容截成空卡（FW-057 T03 确认弹窗分节遇到）。
        const sectionLocator = page.getByTestId(`gallery-${section.id}`);
        await sectionLocator.scrollIntoViewIfNeeded();
        await settle(page);
        await sectionLocator.screenshot({ path: shot });
        const reference =
          'reference' in section
            ? path.join(unitFigma, `${section.reference}.png`)
            : path.resolve('.visual/step5/figma', `${section.figma}.png`);
        const images: Buffer[] = [];
        const labels: string[] = [];
        try {
          images.push(await readFile(reference));
          labels.push(`Figma 组件状态 ${section.figma.replace('-', ':')} · 组件页灰底`);
        } catch {
          labels.push('Figma 组件状态（缺图）');
        }
        if ('additionalFigma' in section) {
          for (const referenceId of section.additionalFigma) {
            images.push(await readFile(path.resolve('.visual/step5/figma', `${referenceId}.png`)));
            labels.push(`Figma 选择器状态 ${referenceId.replace('-', ':')} · 白底`);
          }
        }
        if ('pageInstance' in section && section.pageInstance) {
          images.push(await readFile(path.resolve('.visual/step5/figma', `${section.pageInstance}.png`)));
          labels.push(`Figma 页面实例 ${section.pageInstance.replace('-', ':')} · 白底`);
        }
        images.push(await readFile(shot));
        labels.push(`实现 · ${width}`);
        const cols = images.map(
          (img, i) =>
            '<section><header>' + labels[i] + '</header><img src="data:image/png;base64,' +
            img.toString('base64') + '"></section>',
        );
        await composite.setViewportSize({ width: 760, height: 700 });
        await composite.setContent(
          '<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;display:flex;align-items:flex-start;gap:16px;font:13px sans-serif}section{flex:0 0 auto}header{height:24px;background:#eee;padding:3px 8px}img{display:block;max-width:none}</style>' +
            cols.join(''),
        );
        const compositeWidth = await composite.evaluate(() => document.documentElement.scrollWidth);
        await composite.setViewportSize({ width: compositeWidth, height: 700 });
        await composite.screenshot({
          path: path.join(output, `compare-${section.id}-${width}.png`),
          fullPage: true,
        });
      }
      await page.goto('/');
      await expect(page.getByTestId('login-button')).toBeVisible();
      await page.screenshot({ path: path.join(output, `input-login-${width}.png`), fullPage: true });
      await page.goto('/forgot-password');
      await expect(page.getByTestId('recovery-back-login')).toBeVisible();
    }
    await page.goto('/');
    await page.getByLabel('登录名').fill(inspectorLoginName);
    await page.getByLabel('密码').fill(inspectorPassword);
    await page.getByTestId('login-button').click();
    await page.getByRole('button', { name: 'Northbean', exact: true }).click();
    await expect(page.getByRole('tab', { name: '记录', exact: true })).toBeVisible();
    const recordsResponse = await page.request.get(`${apiBase}/inspector/inspections?limit=1`);
    expect(recordsResponse.status()).toBe(200);
    const recordsPage = (await recordsResponse.json()) as { items: { id: string }[] };
    const recordId = recordsPage.items[0]?.id ?? '00000000-0000-4000-8000-000000000000';
    for (const width of widths) {
      await page.setViewportSize({ width, height });
      await page.goto(`/records/${recordId}`);
      await expect(page.getByRole('button', { name: '返回记录' })).toBeVisible();
      await page.screenshot({ path: path.join(output, `back-row-task-detail-${width}.png`), fullPage: true });
      await page.screenshot({ path: path.join(output, `page-heading-record-detail-${width}.png`), fullPage: true });
    }
    await page.goto('/profile');
    await expect(page.getByRole('button', { name: '退出登录', exact: true })).toBeVisible();
    await page.getByRole('button', { name: '退出登录', exact: true }).click();
    await expect(page.getByTestId('login-button')).toBeVisible();
    await loginAdmin(page);
    await page.getByTestId('admin-entry-templates').click();
    await page.getByRole('button', { name: '新建模板', exact: true }).click();
    await expect(page.getByLabel('模板名称', { exact: true })).toBeVisible();
    for (const width of widths) {
      await page.setViewportSize({ width, height });
      if (width === 390) {
        await page.screenshot({ path: path.join(output, 'real-page-template-controls-390.png'), fullPage: true });
      }
      await page.screenshot({ path: path.join(output, `input-admin-template-${width}.png`), fullPage: true });
    }
  } finally {
    await composite.close();
  }
  await writeFile(path.join(output, 'visual-check.json'), JSON.stringify(reports, null, 2));
  console.log('visual-check', JSON.stringify(reports));
});
