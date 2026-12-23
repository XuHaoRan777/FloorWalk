import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
  type Route,
} from '@playwright/test';
import { apiBase } from '../mobile/admin-fixtures';
import { demoPassword, loginName, send } from '../mobile/demo-screenshot-data';
import { openDemo, runDemoDay, runHistory } from '../mobile/demo-day-script';

const slot = Number(process.env.FW_SLOT);
const webUrl = `http://127.0.0.1:${3100 + slot * 10 + 1}`;
const evidenceDir = path.resolve(
  'docs/work/FW-054-web-style-components/evidence',
);
const fw055EvidenceDir = path.resolve(
  'docs/work/FW-055-web-review-slice/evidence',
);
const fw060EvidenceDir = path.resolve(
  'docs/work/FW-060-web-rollout-dashboard-today/evidence',
);
const fw061EvidenceDir = path.resolve(
  'docs/work/FW-061-web-rollout-config/evidence',
);

type CheckConfig = {
  headingFontSource: string | null;
  headingMinWeight: number;
  minTouch: number;
  palette: string[] | null;
  max: number;
};

/** 变量名从 Web 变量层文件生成，取值由浏览器算出。 */
async function tokenNames() {
  const source = await readFile(
    path.resolve('apps/web/src/styles/web-tokens.css'),
    'utf8',
  );
  return [
    ...new Set(source.match(/--fw-web-[a-z0-9-]+(?=\s*:)/g) ?? []),
  ].sort();
}

function resolveTokens(names: string[]) {
  const root = document.querySelector('.fw-web-next') ?? document.body;
  const host = document.createElement('div');
  host.style.color = 'rgb(1, 2, 3)';
  const probe = document.createElement('div');
  host.append(probe);
  root.append(host);
  const out: Record<string, string> = {};
  for (const name of names) {
    probe.style.color = `var(${name})`;
    const color = getComputedStyle(probe).color;
    probe.style.color = '';
    if (color !== 'rgb(1, 2, 3)') {
      out[name] = color;
      continue;
    }
    probe.style.height = `var(${name})`;
    const height = getComputedStyle(probe).height;
    probe.style.height = '';
    if (height !== 'auto' && height !== '0px') out[name] = height;
  }
  host.remove();
  return out;
}

function toHexList(values: Record<string, string>) {
  const palette = new Set<string>();
  for (const value of Object.values(values)) {
    const srgb = value.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/);
    if (srgb) {
      palette.add(
        `#${[srgb[1], srgb[2], srgb[3]]
          .map((part) =>
            Math.round(Number(part) * 255)
              .toString(16)
              .padStart(2, '0'),
          )
          .join('')
          .toUpperCase()}`,
      );
      continue;
    }
    const parts = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!parts) continue;
    palette.add(
      `#${[parts[1], parts[2], parts[3]]
        .map((part) => Number(part).toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()}`,
    );
  }
  return [...palette].sort();
}

/** 字体是否真的落到字形上：CJK 全角宽度分不出字体，改用 canvas 像素指纹。 */
function fontGlyphProof() {
  const fingerprint = (font: string, text: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = 420;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    if (!ctx) return -1;
    ctx.font = font;
    ctx.textBaseline = 'top';
    ctx.fillText(text, 0, 0);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let sum = 0;
    for (let i = 3; i < data.length; i += 4)
      sum = (sum * 31 + data[i]) % 2147483647;
    return sum;
  };
  const sample = '审核队列冷柜温度';
  return {
    wenkaiMedium: fingerprint(`500 64px 'LXGW WenKai GB'`, sample),
    wenkaiRegular: fingerprint(`400 64px 'LXGW WenKai GB'`, sample),
    systemCjk: fingerprint(`500 64px 'Microsoft YaHei'`, sample),
    plexSans: fingerprint(`400 64px 'IBM Plex Sans'`, 'Review queue 88'),
    monoFallback: fingerprint(`400 64px monospace`, 'Review queue 88'),
  };
}

function loadedFontFaces() {
  return Array.from(document.fonts)
    .filter((face) => /WenKai|Plex Sans/i.test(face.family))
    .map((face) => ({
      family: face.family,
      weight: face.weight,
      status: face.status,
    }));
}

/** visual-check.md「三 实现页」原脚本，CFG 由参数传入。 */
function visualCheck(CFG: CheckConfig) {
  const headingFont = CFG.headingFontSource
    ? new RegExp(CFG.headingFontSource, 'i')
    : null;
  const out: Record<string, unknown> = {
    hScroll: null,
    cutText: [],
    overlap: [],
    thinHeading: [],
    fontNotLoaded: [],
    smallTouch: [],
    offPalette: [],
  };
  const lists = out as unknown as Record<string, string[]>;
  const add = (k: string, s: string) => {
    out[k + 'Count'] = ((out[k + 'Count'] as number) || 0) + 1;
    if (lists[k].length < CFG.max) lists[k].push(s);
  };
  const label = (el: Element) =>
    (
      (el as HTMLElement).innerText ||
      el.getAttribute('aria-label') ||
      el.tagName
    )
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 14);
  const hex = (c: string) => {
    const m = c.match(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?/);
    if (!m || m[4] === '0') return null;
    return (
      '#' +
      [m[1], m[2], m[3]]
        .map((v) => (+v).toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()
    );
  };
  const seen = (el: Element) => {
    const r = el.getBoundingClientRect();
    let box = { l: r.left, t: r.top, r: r.right, b: r.bottom };
    for (let p = el.parentElement; p; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
      const q = p.getBoundingClientRect();
      box = {
        l: Math.max(box.l, q.left),
        t: Math.max(box.t, q.top),
        r: Math.min(box.r, q.right),
        b: Math.min(box.b, q.bottom),
      };
    }
    return box.r - box.l > 1 && box.b - box.t > 1 ? box : null;
  };
  const doc = document.documentElement;
  if (doc.scrollWidth > doc.clientWidth + 1)
    out.hScroll = `页面横向滚动 ${doc.scrollWidth - doc.clientWidth}px`;
  const leaves: Array<{ el: Element; box: ReturnType<typeof seen> }> = [];
  for (const el of Array.from(document.body.querySelectorAll('*'))) {
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0)
      continue;
    const box = seen(el);
    if (!box) continue;
    if (
      Array.from(el.childNodes).some(
        (n) => n.nodeType === 3 && (n.textContent || '').trim(),
      )
    ) {
      leaves.push({ el, box });
      if (s.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1)
        add(
          'cutText',
          `「${label(el)}」文字宽 ${el.scrollWidth} 框宽 ${el.clientWidth}`,
        );
      if (CFG.palette) {
        const c = hex(s.color);
        if (c && !CFG.palette.includes(c))
          add('offPalette', `文字「${label(el)}」${c}`);
      }
    }
    if (CFG.palette) {
      const b = hex(s.backgroundColor);
      if (b && !CFG.palette.includes(b))
        add('offPalette', `底色「${label(el)}」${b}`);
    }
    if (/^H[1-3]$/.test(el.tagName) || el.getAttribute('role') === 'heading') {
      if (+s.fontWeight < CFG.headingMinWeight)
        add('thinHeading', `「${label(el)}」字重 ${s.fontWeight}`);
      if (headingFont && !headingFont.test(s.fontFamily))
        add(
          'fontNotLoaded',
          `「${label(el)}」用的是 ${s.fontFamily.slice(0, 40)}`,
        );
      else if (
        headingFont &&
        !document.fonts.check(`${s.fontWeight} ${s.fontSize} ${s.fontFamily}`)
      )
        add(
          'fontNotLoaded',
          `「${label(el)}」字重 ${s.fontWeight} 的字体文件没有加载`,
        );
    }
    if (
      CFG.minTouch &&
      el.matches(
        'button, a, [role=button], [role=tab], input, select, textarea',
      )
    ) {
      const r = el.getBoundingClientRect();
      if (r.width < CFG.minTouch || r.height < CFG.minTouch)
        add(
          'smallTouch',
          `「${label(el)}」${Math.round(r.width)}×${Math.round(r.height)}`,
        );
    }
  }
  for (let i = 0; i < leaves.length; i++)
    for (let j = i + 1; j < leaves.length; j++) {
      const a = leaves[i];
      const b = leaves[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      if (!a.box || !b.box) continue;
      const w = Math.min(a.box.r, b.box.r) - Math.max(a.box.l, b.box.l);
      const h = Math.min(a.box.b, b.box.b) - Math.max(a.box.t, b.box.t);
      const small = Math.min(
        (a.box.r - a.box.l) * (a.box.b - a.box.t),
        (b.box.r - b.box.l) * (b.box.b - b.box.t),
      );
      if (w > 2 && h > 2 && w * h > 0.3 * small)
        add('overlap', `「${label(a.el)}」×${label(b.el)}」`);
    }
  return {
    url: location.pathname,
    viewport: `${innerWidth}×${innerHeight}`,
    texts: leaves.length,
    ...out,
  };
}

async function openGallery(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`${webUrl}/_design-samples`);
  await expect(page.getByRole('heading', { name: '审核队列' })).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await page.mouse.move(0, 0);
}

async function settleWeb(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images, (image) =>
        image.decode().catch(() => undefined),
      ),
    );
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
}

test('FW-054 AC-01/02/03 基础层样张与变量实测值', async ({ page }) => {
  await mkdir(evidenceDir, { recursive: true });
  await openGallery(page, 1440);
  const names = await tokenNames();
  const tokens = await page.evaluate(resolveTokens, names);
  const fonts = await page.evaluate(loadedFontFaces);
  const proof = await page.evaluate(fontGlyphProof);
  await writeFile(
    path.join(evidenceDir, 'web-tokens.json'),
    JSON.stringify({ tokens, fonts, proof }, null, 2),
    'utf8',
  );
  const locked: Record<string, string> = {
    '--fw-web-primary': 'rgb(22, 119, 255)',
    '--fw-web-primary-strong': 'rgb(9, 88, 217)',
    '--fw-web-canvas': 'rgb(255, 255, 255)',
    '--fw-web-ink': 'rgb(31, 31, 31)',
    '--fw-web-muted': 'rgb(89, 89, 89)',
    '--fw-web-line': 'rgb(240, 240, 240)',
    '--fw-web-line-strong': 'rgb(217, 217, 217)',
    '--fw-web-hover': 'rgb(245, 245, 245)',
    '--fw-web-selected': 'rgb(230, 244, 255)',
    '--fw-web-selected-text': 'rgb(9, 88, 217)',
    '--fw-web-disabled-text': 'rgb(140, 140, 140)',
    '--fw-web-brand-stroke': 'rgb(54, 93, 232)',
    '--fw-web-brand-dot': 'rgb(5, 141, 132)',
    '--fw-web-text-base': '14px',
    '--fw-web-control-height': '32px',
    '--fw-web-control-height-sm': '24px',
    '--fw-web-radius-control': '6px',
    '--fw-web-radius-card': '8px',
  };
  for (const [name, value] of Object.entries(locked)) {
    expect(tokens[name], name).toBe(value);
  }
  expect(proof.wenkaiMedium, '标题文楷 Medium 未落到字形').not.toBe(
    proof.systemCjk,
  );
  expect(proof.wenkaiRegular, '大数字文楷 Regular 未落到字形').not.toBe(
    proof.systemCjk,
  );
  expect(proof.wenkaiMedium, '文楷两档渲染相同').not.toBe(proof.wenkaiRegular);
  expect(proof.plexSans, '正文 IBM Plex Sans 未落到字形').not.toBe(
    proof.monoFallback,
  );
  for (const face of fonts.filter((item) => /WenKai/.test(item.family))) {
    expect(face.status, `${face.family} ${face.weight}`).toBe('loaded');
  }
  // 活组件的计算字体：样张对不代表组件对（盲评提出的验证盲区）
  const liveFonts = await page.evaluate(() => {
    const pick = (selector: string) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const s = getComputedStyle(el);
      return {
        fontFamily: s.fontFamily,
        fontWeight: s.fontWeight,
        fontSize: s.fontSize,
      };
    };
    return {
      pageHeading: pick('.fw-gallery .fw-page-heading h1'),
      sectionTitle: pick('.fw-gallery .fw-section-title'),
      ringNumber: pick('.fw-review-ring__content strong'),
      bodyText: pick('.fw-gallery__desc'),
    };
  });
  await writeFile(
    path.join(evidenceDir, 'live-fonts.json'),
    JSON.stringify(liveFonts, null, 2),
    'utf8',
  );
  for (const key of ['pageHeading', 'sectionTitle', 'ringNumber'] as const) {
    expect(liveFonts[key], key).not.toBeNull();
    expect(liveFonts[key]?.fontFamily, `${key} 标题字体`).toMatch(/WenKai/i);
  }
  expect(liveFonts.ringNumber?.fontWeight, '分数环大数字用 Regular').toBe(
    '400',
  );
  expect(liveFonts.bodyText?.fontFamily, '正文字体').toMatch(/IBM Plex Sans/i);
  for (const id of ['palette', 'type', 'density']) {
    await page.locator(`#${id}`).screenshot({
      path: path.join(evidenceDir, `foundations-${id}-1440.png`),
    });
  }
  expect(Object.keys(tokens).length).toBeGreaterThan(20);
});

test('FW-054 AC-05/06 对照页整页 1440 与 1024 + visual-check', async ({
  page,
}) => {
  await mkdir(evidenceDir, { recursive: true });
  const reports: unknown[] = [];
  for (const width of [1440, 1024]) {
    await openGallery(page, width);
    await page.screenshot({
      path: path.join(evidenceDir, `gallery-${width}.png`),
      fullPage: true,
      animations: 'disabled',
    });
    const names = await tokenNames();
    const palette = toHexList(await page.evaluate(resolveTokens, names));
    const report = await page.evaluate(visualCheck, {
      headingFontSource: 'WenKai|文楷',
      headingMinWeight: 500,
      minTouch: 0,
      palette,
      max: 8,
    });
    reports.push({ width, palette, report });
    console.log(`[visual-check ${width}] ${JSON.stringify(report)}`);
    expect(report.hScroll, `${width} 不得页面级横滚`).toBeNull();
  }
  await writeFile(
    path.join(evidenceDir, 'visual-check.json'),
    JSON.stringify(reports, null, 2),
    'utf8',
  );
});

test('FW-054 AC-04/05 骨架与通用状态样张', async ({ page }) => {
  await mkdir(evidenceDir, { recursive: true });
  await openGallery(page, 1440);
  for (const id of ['shell', 'states']) {
    await page.locator(`#${id}`).screenshot({
      path: path.join(evidenceDir, `components-${id}-1440.png`),
    });
  }
  const dialogs: Array<{ trigger: string; name: string }> = [
    { trigger: '危险确认', name: 'confirm-danger' },
    { trigger: '带输入确认', name: 'confirm-input' },
    { trigger: '提交中', name: 'confirm-busy' },
  ];
  for (const item of dialogs) {
    await page.getByRole('button', { name: item.trigger, exact: true }).click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toBeVisible();
    await dialog.screenshot({
      path: path.join(evidenceDir, `${item.name}-1440.png`),
    });
    if (item.name === 'confirm-busy') {
      // 提交中不许关闭：Esc 与点遮罩都不生效，两个按钮都禁用
      await page.keyboard.press('Escape');
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('button', { name: '取消' })).toBeDisabled();
      continue;
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  }
});

test('FW-054 AC-11 账户菜单点外部关闭后焦点回触发器', async ({ page }) => {
  await openGallery(page, 1440);
  const menu = page.locator('.fw-sidebar-user').first();
  const summary = menu.locator('summary');
  await summary.click();
  await expect(menu).toHaveJSProperty('open', true);
  await page.locator('#density').click();
  await expect(menu).toHaveJSProperty('open', false);
  await expect(summary).toBeFocused();
  await summary.click();
  await expect(menu).toHaveJSProperty('open', true);
  await page.keyboard.press('Escape');
  await expect(menu).toHaveJSProperty('open', false);
  await expect(summary).toBeFocused();
});

test('FW-054 AC-04/05 首片组件样张与浮层', async ({ page }) => {
  await mkdir(evidenceDir, { recursive: true });
  await openGallery(page, 1440);
  for (const id of ['review', 'detail']) {
    await page.locator(`#${id}`).screenshot({
      path: path.join(evidenceDir, `components-${id}-1440.png`),
    });
  }

  const photoTrigger = page.getByRole('button', {
    name: '放大照片',
    exact: true,
  });
  await photoTrigger.click();
  const lightbox = page.getByRole('dialog', { name: '照片放大' });
  await expect(lightbox).toBeVisible();
  await lightbox.screenshot({
    path: path.join(evidenceDir, 'lightbox-1440.png'),
  });
  await page.keyboard.press('Escape');
  await expect(lightbox).toHaveCount(0);
  await expect(photoTrigger).toBeFocused();

  await page.getByRole('button', { name: '打开通知', exact: true }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible();
  await sheet.screenshot({ path: path.join(evidenceDir, 'sheet-1440.png') });
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);

  const tooltipTrigger = page.getByRole('button', {
    name: '为什么禁用',
    exact: true,
  });
  await tooltipTrigger.focus();
  const tooltip = page.getByRole('tooltip');
  await expect(tooltip).toBeVisible();
  await page.screenshot({
    path: path.join(evidenceDir, 'tooltip-1440.png'),
    clip: { x: 0, y: 0, width: 1440, height: 900 },
  });
  await page.keyboard.press('Escape');
  await expect(tooltip).toHaveCount(0);
});

test('FW-054 AC-04 浮层与行内展开的焦点与关闭自测', async ({ page }) => {
  await openGallery(page, 1440);

  // 确认弹窗：焦点落安全项；Esc 关闭后焦点回触发器
  for (const trigger of ['危险确认', '带输入确认']) {
    const button = page.getByRole('button', { name: trigger, exact: true });
    await button.click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: '取消' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(button).toBeFocused();
  }

  // 带输入确认：输入不匹配时确认禁用，匹配后可用
  const typedTrigger = page.getByRole('button', {
    name: '带输入确认',
    exact: true,
  });
  await typedTrigger.click();
  const typedDialog = page.getByRole('alertdialog');
  const confirm = typedDialog.getByRole('button', { name: '确认删除' });
  await expect(confirm).toBeDisabled();
  await typedDialog.getByRole('textbox').fill('开店检查');
  await expect(confirm).toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(typedDialog).toHaveCount(0);

  // 提交中：Esc 不关闭，两个按钮都禁用
  await page.getByRole('button', { name: '提交中', exact: true }).click();
  const busyDialog = page.getByRole('alertdialog');
  await expect(busyDialog).toBeVisible();
  await expect(busyDialog.getByRole('button', { name: '取消' })).toBeDisabled();
  await expect(
    busyDialog.getByRole('button', { name: '正在重置…' }),
  ).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(busyDialog).toBeVisible();
  await page.reload();
  await openGallery(page, 1440);

  // 通知 Sheet：打开后焦点进入，Esc 关闭后焦点回触发器
  const sheetTrigger = page.getByRole('button', {
    name: '打开通知',
    exact: true,
  });
  await sheetTrigger.click();
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean(document.activeElement?.closest('[role="dialog"]')),
      ),
    )
    .toBe(true);
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(sheetTrigger).toBeFocused();

  // 照片放大：首张上一张禁用、下一张换图、原始尺寸可切换、Esc 回缩略图触发器
  const photoTrigger = page.getByRole('button', {
    name: '放大照片',
    exact: true,
  });
  await photoTrigger.click();
  const lightbox = page.getByRole('dialog', { name: '照片放大' });
  await expect(lightbox).toBeVisible();
  await expect(lightbox.getByRole('button', { name: '上一张' })).toBeDisabled();
  await expect(lightbox).toContainText('第 1 / 2 张');
  await lightbox.getByRole('button', { name: '下一张' }).click();
  await expect(lightbox).toContainText('第 2 / 2 张');
  await expect(lightbox.getByRole('button', { name: '下一张' })).toBeDisabled();
  const natural = lightbox.getByRole('button', { name: '原始尺寸' });
  await expect(natural).toHaveAttribute('aria-pressed', 'false');
  await natural.click();
  await expect(natural).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(lightbox).toHaveCount(0);
  await expect(photoTrigger).toBeFocused();

  // Tooltip：键盘焦点触发、Esc 隐藏且焦点留在触发器
  const tooltipTrigger = page.getByRole('button', {
    name: '为什么禁用',
    exact: true,
  });
  await tooltipTrigger.focus();
  const tooltip = page.getByRole('tooltip');
  await expect(tooltip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tooltip).toHaveCount(0);
  await expect(tooltipTrigger).toBeFocused();

  // 行内展开：展开焦点进理由输入框，Esc 收起并把焦点还给「打回」触发器
  const expandSpecimen = page.locator('.fw-spec', {
    has: page.getByRole('button', { name: '为什么禁用', exact: true }),
  });
  const expandTrigger = expandSpecimen.getByRole('button', {
    name: '打回',
    exact: true,
  });
  await expandTrigger.click();
  // 收起时 inert + aria-hidden，role 定位查不到，用 data-slot 判开合
  const region = expandSpecimen.locator('[data-slot="inline-expand"]');
  await expect(region).toHaveAttribute('data-open', 'true');
  await expect(
    expandSpecimen
      .getByRole('group', { name: '填写打回原因' })
      .getByRole('textbox'),
  ).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(region).toHaveAttribute('data-open', 'false');
  await expect(expandTrigger).toBeFocused();
});

test('FW-055 T03 审核队列八态与四档 visual-check', async ({
  page,
  browser,
}) => {
  test.skip(
    process.env.FW055_WEB_SCREENSHOTS !== '1',
    'FW-055 T03 截图取证专用。',
  );
  test.setTimeout(20 * 60_000);
  await mkdir(fw055EvidenceDir, { recursive: true });

  const { demo, clock, managers } = await openDemo(browser);
  await runDemoDay(demo, clock, managers, '2026-12-02');

  await page.clock.install({
    time: new Date('2026-12-02T15:20:00+08:00'),
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${webUrl}/login`);
  await page.getByLabel('登录名', { exact: true }).fill(loginName('admin'));
  await page.getByLabel('密码', { exact: true }).fill(demoPassword);
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await expect(page.getByRole('heading', { name: '总部看板' })).toBeVisible();
  await page
    .getByLabel('控制台导航')
    .getByRole('button', { name: '审核队列', exact: true })
    .click();
  await expect(page.getByRole('heading', { name: '审核队列' })).toBeVisible();
  await expect(page.getByText('正在加载审核队列…')).toHaveCount(0);
  await expect
    .poll(() =>
      page
        .locator('.fw-review-workspace img')
        .evaluateAll((images) =>
          images.some((image) => (image as HTMLImageElement).naturalWidth > 0),
        ),
    )
    .toBe(true);
  await settleWeb(page);
  await page.screenshot({
    path: path.join(fw055EvidenceDir, 't03-typical-day-1440.png'),
    animations: 'disabled',
  });

  const visualReports: Array<{ width: number; result: unknown }> = [];
  const names = await tokenNames();
  for (const width of [1440, 1024, 769, 767]) {
    await page.setViewportSize({ width, height: 900 });
    await settleWeb(page);
    if (width !== 1440)
      await page.screenshot({
        path: path.join(fw055EvidenceDir, `t03-typical-day-${width}.png`),
        animations: 'disabled',
      });
    if (width === 1024) {
      const firstTwoRowsAreVisible = await page
        .locator('.fw-review-queue')
        .evaluate((queue) => {
          const queueBounds = queue.getBoundingClientRect();
          const rows = Array.from(
            queue.querySelectorAll('[data-review-task-id]'),
          ).slice(0, 2);

          return (
            rows.length === 2 &&
            rows.every((row) => {
              const rowBounds = row.getBoundingClientRect();
              return (
                rowBounds.top >= queueBounds.top &&
                rowBounds.bottom <= queueBounds.bottom
              );
            })
          );
        });
      expect(firstTwoRowsAreVisible).toBe(true);
    }
    if (width === 1440 || width === 1024) {
      await page
        .getByRole('group', { name: '审核详情内容' })
        .getByRole('button', { name: /巡检沟通/ })
        .click();
      await expect(
        page.getByRole('heading', { name: '巡检聊天' }),
      ).toBeVisible();
      await settleWeb(page);
      await page.screenshot({
        path: path.join(fw055EvidenceDir, `t03-chat-tab-${width}.png`),
        animations: 'disabled',
      });
      await page
        .getByRole('group', { name: '审核详情内容' })
        .getByRole('button', { name: '检查项', exact: true })
        .click();
      await expect(page.getByRole('heading', { name: '检查项' })).toBeVisible();
      await settleWeb(page);
    }
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
    });
    await page.mouse.move(5, 890);
    await page.waitForTimeout(150);
    const palette = toHexList(await page.evaluate(resolveTokens, names));
    const segmentedColors = await page
      .locator('.fw-review-detail .fw-segmented__item')
      .evaluateAll((buttons) =>
        buttons.map((button) => ({
          label: button.textContent?.trim(),
          color: getComputedStyle(button).color,
          selectedTextToken: getComputedStyle(button).getPropertyValue(
            '--fw-web-selected-text',
          ),
          mutedToken:
            getComputedStyle(button).getPropertyValue('--fw-web-muted'),
        })),
      );
    console.log(
      `[segmented colors ${width}] ${JSON.stringify(segmentedColors)}`,
    );
    const result = (await page.evaluate(visualCheck, {
      headingFontSource: 'WenKai|文楷',
      headingMinWeight: 500,
      minTouch: 0,
      palette,
      max: 8,
    })) as Record<string, unknown>;
    if (width === 767) {
      result.exceptions = [
        'cutText「Toggle Sidebar」： sr-only 可访问名称视觉隐藏于 1px 宽按钮，检查器按源码宽度报出，不会遮挡可见内容。',
      ];
    }
    visualReports.push({ width, result });
    console.log(`[visual-check ${width}] ${JSON.stringify(result)}`);
  }
  await writeFile(
    path.join(fw055EvidenceDir, 't03-visual-check.json'),
    JSON.stringify(visualReports, null, 2),
  );

  await page.setViewportSize({ width: 1440, height: 900 });
  await settleWeb(page);
  await page.route('**/api/review/tasks', async (route) =>
    route.fulfill({ json: [] }),
  );
  await page.getByRole('button', { name: '刷新队列' }).click();
  await expect(
    page.getByText('当前没有待人工或今日已判定任务。'),
  ).toBeVisible();
  await page.screenshot({
    path: path.join(fw055EvidenceDir, 't03-queue-empty-1440.png'),
    animations: 'disabled',
  });
  await page.unroute('**/api/review/tasks');
  await page.getByRole('button', { name: '刷新队列' }).click();
  await expect(
    page.getByRole('button', { name: '查看任务' }).first(),
  ).toBeVisible();

  let startLoading: (() => void) | undefined;
  let releaseLoading: (() => void) | undefined;
  const loadingStarted = new Promise<void>((resolve) => {
    startLoading = resolve;
  });
  await page.route('**/api/review/tasks', async (route) => {
    startLoading?.();
    await new Promise<void>((resolve) => {
      releaseLoading = resolve;
    });
    await route.continue();
  });
  await page.reload();
  await page
    .getByLabel('控制台导航')
    .getByRole('button', { name: '审核队列', exact: true })
    .click();
  await loadingStarted;
  await expect(page.getByRole('status')).toContainText('正在加载审核队列…');
  await page.screenshot({
    path: path.join(fw055EvidenceDir, 't03-queue-loading-1440.png'),
    animations: 'disabled',
  });
  releaseLoading?.();
  await expect(page.getByText('正在加载审核队列…')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: '查看任务' }).first(),
  ).toBeVisible();
  await page.unroute('**/api/review/tasks');

  await page.route('**/api/review/tasks', (route) =>
    route.fulfill({
      status: 403,
      json: { message: '当前账号没有权限执行此操作。' },
    }),
  );
  await page.getByRole('button', { name: '刷新队列' }).click();
  await expect(page.getByText('当前账号没有权限执行此操作。')).toBeVisible();
  await page.screenshot({
    path: path.join(fw055EvidenceDir, 't03-queue-error-1440.png'),
    animations: 'disabled',
  });
  await page.unroute('**/api/review/tasks');
  await page.getByRole('button', { name: '刷新队列' }).click();
  await expect(
    page.getByRole('button', { name: '查看任务' }).first(),
  ).toBeVisible();

  const task = await demo.request.get(`${apiBase}/review/tasks`);
  expect(task.status()).toBe(200);
  const queue = (await task.json()) as Array<{
    id: string;
    name: string;
    site: { name: string };
    taskDate: string;
    items: Array<{
      result: string;
      aiReviewStatus: string | null;
      evidence: unknown[];
    }>;
  }>;
  const manualTask = queue.find((entry) =>
    entry.items.some(
      (item) =>
        item.result === 'pending' &&
        item.aiReviewStatus === 'manual' &&
        item.evidence.length > 0,
    ),
  );
  expect(manualTask, '演示日需有带照片的待人工任务').toBeTruthy();
  if (!manualTask) return;
  await page
    .getByRole('button')
    .filter({ hasText: manualTask.site.name })
    .filter({ hasText: manualTask.taskDate })
    .filter({ hasText: manualTask.name })
    .first()
    .click();

  const reworkTrigger = page
    .locator('.fw-review-item button:not(:disabled)')
    .filter({ hasText: '打回' })
    .first();
  await expect(reworkTrigger).toBeEnabled();
  await reworkTrigger.click();
  const reworkRegion = page.locator('[data-slot="inline-expand"]').filter({
    has: page.getByRole('textbox', { name: '打回理由' }),
  });
  const reason = reworkRegion.getByRole('textbox', { name: '打回理由' });
  await expect(reason).toBeFocused();
  await reason.fill('照片未拍清楚，请补拍。');
  await reason.scrollIntoViewIfNeeded();
  await page.screenshot({
    path: path.join(fw055EvidenceDir, 't03-rework-expanded-1440.png'),
    animations: 'disabled',
  });
  await reworkRegion.getByRole('button', { name: '确认打回' }).click();
  await expect(page.getByText(/已打回「/)).toBeVisible();
  await expect(page.locator('.fw-review-heading h1')).toBeVisible();
  await expect(page.locator('.fw-review-heading__topline')).toBeVisible();
  await expect(page.locator('.fw-review-heading__score')).toBeVisible();
  const currentItem = page.locator('.fw-review-item[data-current="true"]');
  const itemBounds = await currentItem.evaluate((item) => {
    const list = item.closest('.fw-review-items-scroll');
    if (!list) return null;
    const bounds = item.getBoundingClientRect();
    const listBounds = list.getBoundingClientRect();
    return {
      itemTop: bounds.top,
      itemBottom: bounds.bottom,
      listTop: listBounds.top,
      listBottom: listBounds.bottom,
      scrollTop: (list as HTMLElement).scrollTop,
    };
  });
  await page.screenshot({
    path: path.join(fw055EvidenceDir, 't03-auto-advance-1440.png'),
    animations: 'disabled',
  });
  expect(itemBounds).toBeTruthy();
  expect(itemBounds!.itemBottom).toBeGreaterThan(itemBounds!.listTop);
  expect(itemBounds!.itemTop).toBeLessThan(itemBounds!.listBottom);

  const photoTrigger = page.getByRole('button', { name: '放大照片' }).first();
  await expect(photoTrigger).toBeVisible();
  await photoTrigger.click();
  const lightbox = page.getByRole('dialog', { name: '照片放大' });
  await expect(lightbox).toBeVisible();
  await expect
    .poll(() =>
      lightbox
        .locator('img')
        .evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await page.screenshot({
    path: path.join(fw055EvidenceDir, 't03-photo-lightbox-1440.png'),
    animations: 'disabled',
  });
  await page.keyboard.press('Escape');
  await expect(lightbox).toHaveCount(0);

  await page
    .getByLabel('控制台导航')
    .getByRole('button', { name: '总部看板', exact: true })
    .click();
  await expect(page.getByRole('heading', { name: '总部看板' })).toBeVisible();
  const siteRow = page.locator('.fw-dashboard-site-row').first();
  await expect(siteRow).toBeVisible();
  await siteRow.click();
  const capsule = page.locator('[data-slot="filter-capsule"]');
  await expect(capsule).toBeVisible();
  await page.screenshot({
    path: path.join(fw055EvidenceDir, 't03-dashboard-site-filter-1440.png'),
    animations: 'disabled',
  });
});

const dashboardPeriodRoute = '**/api/dashboard/period?**';

async function fw060Shot(page: Page, name: string) {
  await settleWeb(page);
  await page.screenshot({
    path: path.join(fw060EvidenceDir, name),
    animations: 'disabled',
  });
}

async function dashboardReady(page: Page) {
  await expect(page.getByRole('heading', { name: '总部看板' })).toBeVisible();
  await expect(page.getByText('正在加载看板…')).toHaveCount(0);
}

test('FW-060 T01 总部看板特有状态与四档 visual-check', async ({
  page,
  browser,
}) => {
  test.skip(
    process.env.FW060_WEB_SCREENSHOTS !== '1',
    'FW-060 T01 截图取证专用。',
  );
  test.setTimeout(40 * 60_000);
  await mkdir(fw060EvidenceDir, { recursive: true });

  const { demo, clock, managers } = await openDemo(browser);
  const historyDays = Array.from(
    { length: 22 },
    (_, index) => `2026-11-${String(index + 1).padStart(2, '0')}`,
  );
  await runHistory(demo, clock, managers, historyDays, 'varied');
  await runHistory(demo, clock, managers, ['2026-11-23'], 'plain');
  await runDemoDay(demo, clock, managers, '2026-11-24');
  await clock.at('2026-11-24', '15:20', 30);
  for (const period of ['week', 'month'] as const) {
    const response = await demo.request.get(
      `${apiBase}/dashboard/period?period=${period}`,
    );
    expect(response.status()).toBe(200);
    const body = (await response.json()) as { overall: unknown };
    console.log(`[dashboard ${period}] ${JSON.stringify(body.overall)}`);
  }

  await page.clock.install({
    time: new Date('2026-11-24T15:20:30+08:00'),
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${webUrl}/login`);
  await page.getByLabel('登录名', { exact: true }).fill(loginName('admin'));
  await page.getByLabel('密码', { exact: true }).fill(demoPassword);
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await dashboardReady(page);
  await expect(page.getByRole('region', { name: '门店统计' })).toBeVisible();

  const periodGroup = page.getByRole('group', { name: '统计周期' });
  const dimensionGroup = page.getByRole('group', { name: '统计维度' });
  const visualReports: Array<{ width: number; result: unknown }> = [];
  const names = await tokenNames();
  for (const width of [1440, 1024, 769, 767]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
    });
    await page.mouse.move(5, 890);
    await page.waitForTimeout(150);
    await fw060Shot(page, `t01-week-sites-${width}.png`);
    const palette = toHexList(await page.evaluate(resolveTokens, names));
    const result = (await page.evaluate(visualCheck, {
      headingFontSource: 'WenKai|文楷',
      headingMinWeight: 500,
      minTouch: 0,
      palette,
      max: 8,
    })) as Record<string, unknown>;
    visualReports.push({ width, result });
    console.log(`[visual-check ${width}] ${JSON.stringify(result)}`);
  }
  await writeFile(
    path.join(fw060EvidenceDir, 't01-visual-check.json'),
    JSON.stringify(visualReports, null, 2),
  );

  await page.setViewportSize({ width: 1440, height: 900 });
  await dimensionGroup.getByRole('button', { name: '店长排行榜' }).click();
  await expect(page.getByRole('region', { name: '店长排行榜' })).toBeVisible();
  await fw060Shot(page, 't01-week-managers-1440.png');
  await dimensionGroup.getByRole('button', { name: '日期趋势' }).click();
  await expect(page.locator('.fw-board-trend')).toBeVisible();
  await fw060Shot(page, 't01-week-dates-1440.png');

  // 统计维度保持 group + aria-pressed（D-13），方向键在三项间循环并带焦点。
  const siteButton = dimensionGroup.getByRole('button', { name: '门店' });
  const dateButton = dimensionGroup.getByRole('button', { name: '日期趋势' });
  await dateButton.focus();
  await page.keyboard.press('ArrowRight');
  await expect(siteButton).toHaveAttribute('aria-pressed', 'true');
  await expect(siteButton).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(dateButton).toHaveAttribute('aria-pressed', 'true');
  await expect(dateButton).toBeFocused();
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
  });

  const monthButton = periodGroup.getByRole('button', { name: '本月' });
  await monthButton.hover();
  await expect(monthButton).toHaveCSS('background-color', 'rgb(245, 245, 245)');
  await monthButton.click();
  await expect(monthButton).toHaveAttribute('aria-pressed', 'true');
  await dashboardReady(page);
  await expect(page.getByText(/本月应完成/)).toBeVisible();
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't01-month-dates-1440.png');
  await dimensionGroup.getByRole('button', { name: '店长排行榜' }).click();
  await fw060Shot(page, 't01-month-managers-1440.png');
  await siteButton.click();
  await expect(page.getByRole('region', { name: '门店统计' })).toBeVisible();
  await fw060Shot(page, 't01-month-sites-1440.png');
  await page.locator('.fw-dashboard-site-row').first().hover();
  await fw060Shot(page, 't01-month-site-row-hover-1440.png');
  await page.mouse.move(5, 890);

  await periodGroup.getByRole('button', { name: '本周' }).click();
  await dashboardReady(page);
  await expect(page.getByText(/本周应完成/)).toBeVisible();

  let release: (() => void) | undefined;
  const hold = async (route: Route) => {
    await new Promise<void>((resolve) => {
      release = resolve;
    });
    await route.continue();
  };
  await page.route(dashboardPeriodRoute, hold);
  await page.getByRole('button', { name: '刷新看板' }).click();
  await expect(page.locator('.fw-board__refreshing')).toBeVisible();
  await expect(page.getByRole('region', { name: '门店统计' })).toBeVisible();
  await expect(page.getByRole('button', { name: '刷新看板' })).toBeDisabled();
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't01-refreshing-1440.png');
  await expect.poll(() => release !== undefined).toBe(true);
  release?.();
  await dashboardReady(page);
  await page.unroute(dashboardPeriodRoute, hold);

  release = undefined;
  await page.route(dashboardPeriodRoute, hold);
  await page.reload();
  await expect(page.locator('.fw-state[role="status"]')).toContainText(
    '正在加载看板…',
  );
  await fw060Shot(page, 't01-loading-1440.png');
  await expect.poll(() => release !== undefined).toBe(true);
  release?.();
  await dashboardReady(page);
  await page.unroute(dashboardPeriodRoute, hold);

  // 整屏空：保留门店与日期，只把各项指标归零（与新商家首周一致）。
  const zero = {
    expected: 0,
    completed: 0,
    completionRate: null,
    overdue: 0,
    averageScore: null,
  };
  const emptyPeriod = async (route: Route) => {
    const response = await route.fetch();
    const body = (await response.json()) as {
      sites: Array<{ metrics: unknown }>;
      dates: Array<{ metrics: unknown }>;
    };
    await route.fulfill({
      response,
      json: {
        ...body,
        overall: zero,
        sites: body.sites.map((entry) => ({ ...entry, metrics: zero })),
        managers: [],
        dates: body.dates.map((entry) => ({ ...entry, metrics: zero })),
      },
    });
  };
  await page.route(dashboardPeriodRoute, emptyPeriod);
  await page.getByRole('button', { name: '刷新看板' }).click();
  await expect(page.getByText('本周暂无数据')).toBeVisible();
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't01-week-empty-1440.png');
  await periodGroup.getByRole('button', { name: '本月' }).click();
  await expect(page.getByText('本月暂无数据')).toBeVisible();
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't01-month-empty-1440.png');
  await page.unroute(dashboardPeriodRoute, emptyPeriod);
  await periodGroup.getByRole('button', { name: '本周' }).click();
  await dashboardReady(page);

  const noManagers = async (route: Route) => {
    const response = await route.fetch();
    const body = (await response.json()) as Record<string, unknown>;
    await route.fulfill({ response, json: { ...body, managers: [] } });
  };
  await page.route(dashboardPeriodRoute, noManagers);
  await page.getByRole('button', { name: '刷新看板' }).click();
  await dashboardReady(page);
  await dimensionGroup.getByRole('button', { name: '店长排行榜' }).click();
  await expect(page.getByText('本周暂无店长提交')).toBeVisible();
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't01-week-managers-empty-1440.png');
  await page.unroute(dashboardPeriodRoute, noManagers);
  await siteButton.click();

  const forbidden = (route: Route) =>
    route.fulfill({
      status: 403,
      json: { message: '当前账号没有权限执行此操作。' },
    });
  await page.route(dashboardPeriodRoute, forbidden);
  await page.getByRole('button', { name: '刷新看板' }).click();
  await expect(page.getByText('当前账号没有权限执行此操作。')).toBeVisible();
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't01-error-1440.png');
  await page.unroute(dashboardPeriodRoute, forbidden);
  await page.getByRole('button', { name: '刷新看板' }).click();
  await dashboardReady(page);
  await expect(page.getByRole('region', { name: '门店统计' })).toBeVisible();
});

const todayRoute = '**/api/dashboard/today';
const reviewQueueRoute = '**/api/review/tasks';

async function todayReady(page: Page) {
  await expect(page.getByRole('heading', { name: '今日视图' })).toBeVisible();
  await expect(page.getByText('正在加载今日任务…')).toHaveCount(0);
  await expect(page.getByText('正在加载待处理任务…')).toHaveCount(0);
}

/** 挂起命中的请求，直到 release；轮询期间多次命中也一并放行。 */
function holdRoute() {
  const waiting: Array<() => void> = [];
  return {
    handler: async (route: Route) => {
      await new Promise<void>((resolve) => waiting.push(resolve));
      await route.continue().catch(() => undefined);
    },
    held: () => waiting.length > 0,
    release: () => waiting.splice(0).forEach((resolve) => resolve()),
  };
}

test('FW-060 T02 今日视图特有状态与四档 visual-check', async ({
  page,
  browser,
}) => {
  test.skip(
    process.env.FW060_WEB_SCREENSHOTS !== '1',
    'FW-060 T02 截图取证专用。',
  );
  test.setTimeout(30 * 60_000);
  await mkdir(fw060EvidenceDir, { recursive: true });

  const { demo, clock, managers } = await openDemo(browser);
  await runDemoDay(demo, clock, managers, '2026-11-24');
  await clock.at('2026-11-24', '15:20', 30);
  const todayResponse = await demo.request.get(`${apiBase}/dashboard/today`);
  expect(todayResponse.status()).toBe(200);
  const today = (await todayResponse.json()) as {
    summary: unknown;
    tasks: Array<{ status: string; criticalFailure: boolean }>;
  };
  const statusCounts = today.tasks.reduce<Record<string, number>>(
    (counts, task) => ({
      ...counts,
      [task.status]: (counts[task.status] ?? 0) + 1,
    }),
    {},
  );
  console.log(
    `[today] summary=${JSON.stringify(today.summary)} rows=${today.tasks.length} status=${JSON.stringify(statusCounts)} critical=${today.tasks.filter((task) => task.criticalFailure).length}`,
  );

  await page.clock.install({
    time: new Date('2026-11-24T15:20:30+08:00'),
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${webUrl}/login`);
  await page.getByLabel('登录名', { exact: true }).fill(loginName('admin'));
  await page.getByLabel('密码', { exact: true }).fill(demoPassword);
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await dashboardReady(page);
  await page
    .getByLabel('控制台导航')
    .getByRole('button', { name: '今日视图', exact: true })
    .click();
  await todayReady(page);
  await expect(page.locator('.fw-page-heading h1').first()).toBeVisible();
  for (const label of ['今日汇总', '警告', '各店今日任务', '待我处理'])
    await expect(page.getByLabel(label, { exact: true })).toBeVisible();

  const visualReports: Array<{ width: number; result: unknown }> = [];
  const names = await tokenNames();
  for (const width of [1440, 1024, 769, 767]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
    });
    await page.mouse.move(5, 890);
    await page.waitForTimeout(150);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBe(0);
    await fw060Shot(page, `t02-typical-day-${width}.png`);
    const palette = toHexList(await page.evaluate(resolveTokens, names));
    const result = (await page.evaluate(visualCheck, {
      headingFontSource: 'WenKai|文楷',
      headingMinWeight: 500,
      minTouch: 0,
      palette,
      max: 8,
    })) as Record<string, unknown>;
    visualReports.push({ width, result });
    console.log(`[visual-check ${width}] ${JSON.stringify(result)}`);
  }
  await writeFile(
    path.join(fw060EvidenceDir, 't02-visual-check.json'),
    JSON.stringify(visualReports, null, 2),
  );
  // #main 是固定高的滚动区，fullPage 截不到表底；临时把视口拉到内容高度再截整页。
  const mainOverflow = await page
    .locator('#main')
    .evaluate((main) => main.scrollHeight - main.clientHeight);
  await page.setViewportSize({ width: 1440, height: 900 + mainOverflow });
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't02-typical-day-full-1440.png');
  await page.setViewportSize({ width: 1440, height: 900 });
  const nav = page.getByLabel('控制台导航');
  const openToday = async () => {
    await nav.getByRole('button', { name: '总部看板', exact: true }).click();
    await dashboardReady(page);
    await nav.getByRole('button', { name: '今日视图', exact: true }).click();
  };
  const refresh = page.getByRole('button', { name: '刷新今日视图' });

  // 业务态：demo 当天 15:20 已有未开始/进行中/已提交/逾期；门店停用与严重项不合格在
  // 当天主组织没有，用 page.route 在真实响应上改两行（南湖店停用、桂花巷午间严重项不合格）。
  type TodayBody = {
    tasks: Array<{
      name: string;
      status: string;
      criticalFailure: boolean;
      site: { code: string; active: boolean };
    }>;
  };
  const businessStates = async (route: Route) => {
    const response = await route.fetch();
    const body = (await response.json()) as TodayBody;
    const tasks = body.tasks.map((task) => ({
      ...task,
      site:
        task.site.code === 'QH-003'
          ? { ...task.site, active: false }
          : task.site,
      criticalFailure:
        task.criticalFailure ||
        (task.site.code === 'QH-002' && task.name === '午间运营巡检'),
    }));
    await route.fulfill({ response, json: { ...body, tasks } });
  };
  await page.route(todayRoute, businessStates);
  await refresh.click();
  await todayReady(page);
  const table = page.getByRole('region', { name: '各店今日任务' });
  for (const text of ['未开始', '进行中', '已提交', '逾期', '已停用'])
    await expect(table.getByText(text, { exact: true }).first()).toBeVisible();
  await expect(
    page.getByRole('region', { name: '警告', exact: true }),
  ).toContainText('严重项不合格');
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't02-business-states-1440.png');
  // 停用门店的行在首屏以下，滚到第一条「已停用」再截一张。
  await table
    .getByText('已停用', { exact: true })
    .first()
    .scrollIntoViewIfNeeded();
  await fw060Shot(page, 't02-site-inactive-1440.png');
  await page.locator('#main').evaluate((main) => main.scrollTo(0, 0));
  await page.unroute(todayRoute, businessStates);

  // 刷新中：保留汇总与任务表，页头提示，刷新按钮禁用。
  const refreshHold = holdRoute();
  await page.route(todayRoute, refreshHold.handler);
  await refresh.click();
  await expect(page.locator('.fw-board__refreshing')).toBeVisible();
  await expect(table).toBeVisible();
  await expect(refresh).toBeDisabled();
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't02-refreshing-1440.png');
  await expect.poll(refreshHold.held).toBe(true);
  refreshHold.release();
  await todayReady(page);
  await page.unroute(todayRoute, refreshHold.handler);

  // 首次加载：从看板切回今日视图前挂起今日接口。
  const loadHold = holdRoute();
  await page.route(todayRoute, loadHold.handler);
  await openToday();
  await expect(page.locator('.fw-state[role="status"]')).toContainText(
    '正在加载今日任务…',
  );
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't02-loading-1440.png');
  await expect.poll(loadHold.held).toBe(true);
  loadHold.release();
  await todayReady(page);
  await page.unroute(todayRoute, loadHold.handler);

  // 待处理加载：挂起审核队列接口后点刷新（今日接口正常返回）。
  const queueHold = holdRoute();
  await page.route(reviewQueueRoute, queueHold.handler);
  await refresh.click();
  await expect(page.getByText('正在加载待处理任务…')).toBeVisible();
  await expect(page.getByText('正在加载今日任务…')).toHaveCount(0);
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't02-pending-loading-1440.png');
  await expect.poll(queueHold.held).toBe(true);
  queueHold.release();
  await page.unroute(reviewQueueRoute, queueHold.handler);
  await todayReady(page);

  // 警告空 + 待处理空：去掉逾期与严重项，审核队列清空。
  const noWarnings = async (route: Route) => {
    const response = await route.fetch();
    const body = (await response.json()) as TodayBody & {
      summary: Record<string, number>;
    };
    const tasks = body.tasks.map((task) => ({
      ...task,
      criticalFailure: false,
      status: task.status === 'overdue' ? 'submitted' : task.status,
    }));
    await route.fulfill({
      response,
      json: { ...body, tasks, summary: { ...body.summary, overdue: 0 } },
    });
  };
  const emptyQueue = (route: Route) => route.fulfill({ json: [] });
  await page.route(todayRoute, noWarnings);
  await page.route(reviewQueueRoute, emptyQueue);
  await refresh.click();
  await todayReady(page);
  await expect(page.getByText('今日暂无警告')).toBeVisible();
  await expect(page.getByText('暂无待人工审核任务')).toBeVisible();
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't02-warnings-pending-empty-1440.png');
  await page.unroute(todayRoute, noWarnings);

  // 今日无任务：汇总归零、任务空，待处理仍空。
  const noTasks = async (route: Route) => {
    const response = await route.fetch();
    const body = (await response.json()) as Record<string, unknown>;
    await route.fulfill({
      response,
      json: {
        ...body,
        tasks: [],
        summary: { expected: 0, completed: 0, overdue: 0 },
      },
    });
  };
  await page.route(todayRoute, noTasks);
  await refresh.click();
  await todayReady(page);
  await expect(page.getByText('今日无任务')).toBeVisible();
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't02-empty-1440.png');
  await page.unroute(todayRoute, noTasks);
  await page.unroute(reviewQueueRoute, emptyQueue);

  // 出错：今日接口 403，首屏只剩页头、错误横幅与待我处理。
  const forbidden = (route: Route) =>
    route.fulfill({
      status: 403,
      json: { message: '当前账号没有权限执行此操作。' },
    });
  await page.route(todayRoute, forbidden);
  await openToday();
  await expect(page.getByText('当前账号没有权限执行此操作。')).toBeVisible();
  await todayReady(page);
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't02-error-1440.png');
  await page.unroute(todayRoute, forbidden);
  await refresh.click();
  await todayReady(page);
  await expect(table).toBeVisible();
});

type DemoNotification = {
  id: string;
  type: string;
  createdAt: string;
  readAt: string | null;
  payload: Record<string, unknown>;
};
const notificationsRoute = '**/api/me/notifications?**';
const inspectionRoute = '**/api/inspections/*';

async function fw060VisualCheck(page: Page, names: string[]) {
  const palette = toHexList(await page.evaluate(resolveTokens, names));
  return (await page.evaluate(visualCheck, {
    headingFontSource: 'WenKai|文楷',
    headingMinWeight: 500,
    minTouch: 0,
    palette,
    max: 8,
  })) as Record<string, unknown>;
}

function inboxSummary(list: DemoNotification[]) {
  return list.map(
    (entry) =>
      `${entry.createdAt.slice(11, 16)} ${entry.type}${entry.readAt ? '' : '*'}`,
  );
}

/** 改写列表接口的真实响应：fn 收到真实通知数组，返回要展示的数组。 */
function rewriteNotifications(
  fn: (list: DemoNotification[]) => DemoNotification[],
) {
  return async (route: Route) => {
    const response = await route.fetch();
    const body = (await response.json()) as {
      notifications: DemoNotification[];
    };
    await route.fulfill({
      response,
      json: { ...body, notifications: fn(body.notifications) },
    });
  };
}

async function loginAdminAt1520(page: Page) {
  await page.clock.install({
    time: new Date('2026-11-24T15:20:30+08:00'),
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${webUrl}/login`);
  await page.getByLabel('登录名', { exact: true }).fill(loginName('admin'));
  await page.getByLabel('密码', { exact: true }).fill(demoPassword);
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await dashboardReady(page);
}

test('FW-060 T03 通知收件箱特有状态、焦点与四档 visual-check', async ({
  page,
  browser,
}) => {
  test.skip(
    process.env.FW060_WEB_SCREENSHOTS !== '1',
    'FW-060 T03 截图取证专用。',
  );
  test.setTimeout(30 * 60_000);
  await mkdir(fw060EvidenceDir, { recursive: true });
  const { demo, clock, managers } = await openDemo(browser);
  await runDemoDay(demo, clock, managers, '2026-11-24');
  await clock.at('2026-11-24', '15:20', 30);
  const adminBody = (await (
    await demo.request.get(`${apiBase}/me/notifications`)
  ).json()) as { notifications: DemoNotification[] };
  const unreadBody = (await (
    await demo.request.get(`${apiBase}/me/notifications/unread-count`)
  ).json()) as { count: number };
  console.log(
    `[inbox admin] unread=${unreadBody.count} page=${adminBody.notifications.length} ${JSON.stringify(inboxSummary(adminBody.notifications))}`,
  );

  await loginAdminAt1520(page);
  const bell = page.getByRole('button', { name: /^通知/ });
  const sheet = page.getByRole('dialog');
  const inboxReady = async () => {
    await expect(sheet).toBeVisible();
    await expect(
      sheet.getByRole('heading', { name: '通知', exact: true }),
    ).toBeVisible();
    await expect(sheet.getByText('正在更新…')).toHaveCount(0);
  };
  const openInbox = async () => {
    await bell.click();
    await inboxReady();
  };
  const closeInbox = async () => {
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
  };

  // 焦点：打开后焦点进 Sheet；Esc 关闭回铃铛；点遮罩关闭也回铃铛。
  await openInbox();
  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean(document.activeElement?.closest('[role="dialog"]')),
      ),
    )
    .toBe(true);
  await closeInbox();
  await expect(bell).toBeFocused();
  await openInbox();
  await page.mouse.click(40, 450);
  await expect(sheet).toHaveCount(0);
  await expect(bell).toBeFocused();

  // 作用域：Portal 内补了 .fw-web-next，标题用文楷，按钮与页内同款同高。
  await openInbox();
  const scope = await sheet.evaluate((element) => ({
    scoped: element.classList.contains('fw-web-next'),
    headingFont: getComputedStyle(element.querySelector('h2')!).fontFamily,
    markAllHeight: Array.from(element.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('全部已读'))
      ?.getBoundingClientRect().height,
  }));
  const pageButtonHeight = await page
    .locator('.fw-console-pending-button')
    .evaluate((button) => button.getBoundingClientRect().height);
  console.log(
    `[inbox scope] ${JSON.stringify(scope)} pageButton=${pageButtonHeight}`,
  );
  expect(scope.scoped).toBe(true);
  expect(scope.headingFont).toMatch(/WenKai|文楷/i);
  expect(scope.markAllHeight).toBe(pageButtonHeight);

  const visualReports: Array<{ width: number; result: unknown }> = [];
  const names = await tokenNames();
  for (const width of [1440, 1024, 769, 767]) {
    if (width !== 1440) {
      await closeInbox();
      await page.setViewportSize({ width, height: 900 });
      await openInbox();
    }
    await page.mouse.move(5, 890);
    await page.waitForTimeout(150);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBe(0);
    await fw060Shot(page, `t03-inbox-typical-day-${width}.png`);
    // 整页口径会把遮罩下的看板文字与 Sheet 文字记成 overlap（模态本来就盖住背景），
    // 只记数；Sheet 自身的检查在隐藏 #root 后再跑一次，以这次为准。
    const fullPage = await fw060VisualCheck(page, names);
    await page.evaluate(() => {
      document.getElementById('root')!.style.visibility = 'hidden';
    });
    const result = await fw060VisualCheck(page, names);
    await page.evaluate(() => {
      document.getElementById('root')!.style.visibility = '';
    });
    visualReports.push({
      width,
      result,
      fullPageOverlapCount: fullPage.overlapCount ?? 0,
    } as { width: number; result: unknown });
    console.log(`[visual-check inbox ${width}] ${JSON.stringify(result)}`);
  }
  await writeFile(
    path.join(fw060EvidenceDir, 't03-inbox-visual-check.json'),
    JSON.stringify(visualReports, null, 2),
  );
  await closeInbox();
  await page.setViewportSize({ width: 1440, height: 900 });

  // 行悬停：中性底。
  await openInbox();
  const firstRow = sheet.locator('.fw-notification-row').first();
  await firstRow.hover();
  await expect(firstRow).toHaveCSS('background-color', 'rgb(245, 245, 245)');
  await fw060Shot(page, 't03-inbox-row-hover-1440.png');
  await closeInbox();

  // 加载中：挂起列表接口后打开。
  const loadHold = holdRoute();
  await page.route(notificationsRoute, loadHold.handler);
  await bell.click();
  await expect(sheet.getByRole('status')).toContainText('正在更新…');
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't03-inbox-loading-1440.png');
  await expect.poll(loadHold.held).toBe(true);
  loadHold.release();
  await inboxReady();
  await page.unroute(notificationsRoute, loadHold.handler);
  await closeInbox();

  // 列表很多：补到 20 条（上限），滚到底。
  const padded = rewriteNotifications((list) =>
    Array.from({ length: 20 }, (_, index) => ({
      ...list[index % list.length],
      id: crypto.randomUUID(),
    })),
  );
  await page.route(notificationsRoute, padded);
  await openInbox();
  await expect(sheet.locator('.fw-notification-row')).toHaveCount(20);
  const body = sheet.locator('.fw-notification-inbox__body');
  const overflow = await body.evaluate((element) => ({
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight,
  }));
  expect(overflow.scrollHeight).toBeGreaterThan(overflow.clientHeight);
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't03-inbox-many-top-1440.png');
  await body.evaluate((element) => element.scrollTo(0, element.scrollHeight));
  await expect(
    sheet.getByRole('heading', { name: '通知', exact: true }),
  ).toBeInViewport();
  await fw060Shot(page, 't03-inbox-many-bottom-1440.png');
  await page.unroute(notificationsRoute, padded);
  await closeInbox();

  // 空：列表与未读数都清空。
  const emptyList = rewriteNotifications(() => []);
  const zeroCount = (route: Route) => route.fulfill({ json: { count: 0 } });
  await page.route(notificationsRoute, emptyList);
  await page.route('**/api/me/notifications/unread-count', zeroCount);
  await openInbox();
  await expect(sheet.getByText('暂无通知')).toBeVisible();
  await expect(sheet.getByRole('button', { name: '全部已读' })).toBeDisabled();
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't03-inbox-empty-1440.png');
  await page.unroute(notificationsRoute, emptyList);
  await page.unroute('**/api/me/notifications/unread-count', zeroCount);
  await closeInbox();

  // 出错：刷新页面后首次打开列表接口 500。
  await page.reload();
  await dashboardReady(page);
  const failing = (route: Route) =>
    route.fulfill({
      status: 500,
      json: { message: '服务暂时不可用，请稍后重试。' },
    });
  await page.route(notificationsRoute, failing);
  await bell.click();
  await expect(sheet.getByRole('alert')).toContainText(
    '服务暂时不可用，请稍后重试。',
  );
  await expect(sheet.getByText('正在更新…')).toHaveCount(0);
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't03-inbox-error-1440.png');
  await page.unroute(notificationsRoute, failing);
  await closeInbox();

  // 全部已读（真实写入，放最后）：标签全变已读，按钮禁用，铃铛角标消失。
  await openInbox();
  await expect(sheet.getByText('未读', { exact: true }).first()).toBeVisible();
  await sheet.getByRole('button', { name: '全部已读' }).click();
  await expect(sheet.getByText('未读', { exact: true })).toHaveCount(0);
  await expect(sheet.getByRole('button', { name: '全部已读' })).toBeDisabled();
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't03-inbox-all-read-1440.png');
  await closeInbox();
  await expect(
    page.getByRole('button', { name: '通知', exact: true }),
  ).toBeVisible();
});

/** 店长 Web：沿用 demo 脚本里已登录的店长上下文开页，进控制台。 */
async function managerConsole(
  managers: Awaited<ReturnType<typeof openDemo>>['managers'],
  code: 'QH-001' | 'QH-002' | 'QH-003',
) {
  const context = managers[code].context as unknown as {
    newPage: () => Promise<Page>;
  };
  const page = await context.newPage();
  await page.clock.install({
    time: new Date('2026-11-24T15:20:30+08:00'),
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${webUrl}/login`);
  await expect(
    page.getByRole('heading', { name: '请使用手机端' }),
  ).toBeVisible();
  const body = (await (
    await page.request.get(`${apiBase}/me/notifications`)
  ).json()) as { notifications: DemoNotification[] };
  console.log(
    `[inbox ${code}] ${JSON.stringify(inboxSummary(body.notifications))}`,
  );
  return { page, list: body.notifications.slice(0, 20) };
}

async function openTargetAt(page: Page, index: number) {
  await page.getByRole('button', { name: /^通知/ }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByText('正在更新…')).toHaveCount(0);
  await sheet.locator('.fw-notification-row').nth(index).click();
  await expect(sheet).toHaveCount(0);
}

async function targetReady(page: Page) {
  await expect(page.getByRole('heading', { name: '巡检详情' })).toBeVisible();
  await expect(page.getByText('正在加载巡检…')).toHaveCount(0);
}

async function backToNotices(page: Page) {
  await page.getByRole('button', { name: '返回通知' }).click();
  await expect(
    page.getByRole('heading', { name: '请使用手机端' }),
  ).toBeVisible();
}

test('FW-060 T03 通知目标详情特有状态与四档 visual-check', async ({
  page,
  browser,
}) => {
  test.skip(
    process.env.FW060_WEB_SCREENSHOTS !== '1',
    'FW-060 T03 截图取证专用。',
  );
  test.setTimeout(30 * 60_000);
  await mkdir(fw060EvidenceDir, { recursive: true });
  const { demo, clock, managers } = await openDemo(browser);
  await runDemoDay(demo, clock, managers, '2026-11-24');
  await clock.at('2026-11-24', '15:20', 30);

  // 管理员：聊天通知进只读巡检详情（冷柜进行中），默认停在巡检沟通。
  await loginAdminAt1520(page);
  await page.getByRole('button', { name: /^通知/ }).click();
  await page
    .getByRole('dialog')
    .locator('.fw-notification-row')
    .filter({ hasText: '巡检有新消息' })
    .first()
    .click();
  await targetReady(page);
  await expect(
    page
      .getByRole('group', { name: '巡检详情内容' })
      .getByRole('button', { name: /巡检沟通/ }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('textbox', { name: '聊天内容' })).toBeVisible();
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't03-target-admin-chat-1440.png');
  await page
    .getByRole('group', { name: '巡检详情内容' })
    .getByRole('button', { name: '检查项' })
    .click();
  await expect(page.getByLabel('检查项', { exact: true })).toBeVisible();
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't03-target-admin-items-1440.png');

  // 店长 B：最新一条「检查项被打回」= 下午冷柜（进行中 + 打回理由），作典型一天。
  const b = await managerConsole(managers, 'QH-002');
  const reworkIndex = b.list.findIndex((entry) => entry.type === 'item_rework');
  expect(reworkIndex).toBeGreaterThanOrEqual(0);
  await openTargetAt(b.page, reworkIndex);
  await targetReady(b.page);
  await expect(b.page.getByText(/^打回理由：/)).toBeVisible();
  await expect(b.page.getByLabel('检查项', { exact: true })).toBeVisible();

  const visualReports: Array<{ width: number; result: unknown }> = [];
  const names = await tokenNames();
  for (const width of [1440, 1024, 769, 767]) {
    await b.page.setViewportSize({ width, height: 900 });
    await b.page.mouse.move(5, 890);
    await b.page.waitForTimeout(150);
    expect(
      await b.page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBe(0);
    await fw060Shot(b.page, `t03-target-typical-day-${width}.png`);
    const result = await fw060VisualCheck(b.page, names);
    visualReports.push({ width, result });
    console.log(`[visual-check target ${width}] ${JSON.stringify(result)}`);
  }
  await writeFile(
    path.join(fw060EvidenceDir, 't03-target-visual-check.json'),
    JSON.stringify(visualReports, null, 2),
  );
  await b.page.setViewportSize({ width: 1440, height: 900 });
  await backToNotices(b.page);

  // 店长 B：整单通过 / 整单不合格。
  const decided = (status: string) =>
    b.list.findIndex(
      (entry) =>
        entry.type === 'inspection_decided' && entry.payload.status === status,
    );
  for (const [status, name] of [
    ['passed', 'passed'],
    ['failed', 'failed'],
  ] as const) {
    const index = decided(status);
    if (index < 0) {
      console.log(`[target] 店长 B 无 ${status} 判定通知，跳过`);
      continue;
    }
    await openTargetAt(b.page, index);
    await targetReady(b.page);
    await b.page.mouse.move(5, 890);
    await fw060Shot(b.page, `t03-target-${name}-1440.png`);
    await backToNotices(b.page);
  }

  // 店长 C：开店检查整单不合格，消防通道（严重项）不合格。
  const c = await managerConsole(managers, 'QH-003');
  let criticalIndex = -1;
  for (const [index, entry] of c.list.entries()) {
    if (
      entry.type !== 'inspection_decided' ||
      entry.payload.status !== 'failed'
    )
      continue;
    const detail = (await (
      await c.page.request.get(
        `${apiBase}/inspections/${String(entry.payload.inspectionId)}`,
      )
    ).json()) as { items: Array<{ critical: boolean; result: string }> };
    if (detail.items.some((item) => item.critical && item.result === 'fail')) {
      criticalIndex = index;
      break;
    }
  }
  console.log(`[target] 店长 C 严重项不合格通知位置 ${criticalIndex}`);
  expect(criticalIndex).toBeGreaterThanOrEqual(0);
  await openTargetAt(c.page, criticalIndex);
  await targetReady(c.page);
  await expect(
    c.page.getByText('严重项', { exact: true }).first(),
  ).toBeVisible();
  await c.page.mouse.move(5, 890);
  await fw060Shot(c.page, 't03-target-failed-critical-1440.png');
  await backToNotices(c.page);
  await c.page.close();

  // 加载中：挂起巡检接口。
  const loadHold = holdRoute();
  await b.page.route(inspectionRoute, loadHold.handler);
  await openTargetAt(b.page, reworkIndex);
  await expect(b.page.getByRole('status')).toContainText('正在加载巡检…');
  await b.page.mouse.move(5, 890);
  await fw060Shot(b.page, 't03-target-loading-1440.png');
  await expect.poll(loadHold.held).toBe(true);
  loadHold.release();
  await targetReady(b.page);
  await b.page.unroute(inspectionRoute, loadHold.handler);
  await backToNotices(b.page);

  // 出错：巡检接口 500。
  const failing = (route: Route) =>
    route.fulfill({
      status: 500,
      json: { message: '服务暂时不可用，请稍后重试。' },
    });
  await b.page.route(inspectionRoute, failing);
  await openTargetAt(b.page, reworkIndex);
  await expect(b.page.getByRole('alert')).toContainText(
    '服务暂时不可用，请稍后重试。',
  );
  await expect(b.page.getByRole('button', { name: '返回通知' })).toBeVisible();
  await b.page.mouse.move(5, 890);
  await fw060Shot(b.page, 't03-target-error-1440.png');
  await b.page.unroute(inspectionRoute, failing);
  await backToNotices(b.page);

  // 无可访问详情：店长收到只带 taskId 的通知（列表头部补一条已读的逾期通知）。
  const taskId = String(b.list[reworkIndex].payload.taskId);
  const withOverdue = rewriteNotifications((list) => [
    {
      id: crypto.randomUUID(),
      type: 'task_overdue',
      createdAt: '2026-11-24T07:20:30.000Z',
      readAt: '2026-11-24T07:20:30.000Z',
      payload: { taskId },
    },
    ...list,
  ]);
  await b.page.route(notificationsRoute, withOverdue);
  await openTargetAt(b.page, 0);
  // 组件抛的是普通 Error，getErrorMessage 只透传 ApiError，实际显示通用文案（待定行记录）。
  await expect(b.page.getByRole('alert')).toContainText(
    '页面加载失败，请稍后重试。',
  );
  await b.page.mouse.move(5, 890);
  await fw060Shot(b.page, 't03-target-no-access-1440.png');
  await b.page.unroute(notificationsRoute, withOverdue);
  await backToNotices(b.page);
  await b.page.close();
});

test('FW-060 T04 店长提示页、头像菜单与四档 visual-check', async ({
  browser,
}) => {
  test.skip(
    process.env.FW060_WEB_SCREENSHOTS !== '1',
    'FW-060 T04 截图取证专用。',
  );
  test.setTimeout(30 * 60_000);
  await mkdir(fw060EvidenceDir, { recursive: true });
  const { demo, clock, managers } = await openDemo(browser);
  await runDemoDay(demo, clock, managers, '2026-11-24');
  await clock.at('2026-11-24', '15:20', 30);

  const { page } = await managerConsole(managers, 'QH-001');
  const notice = page.locator('.fw-inspector-notice');
  await expect(notice).toBeVisible();
  await expect(notice.locator('h1')).toHaveText('请使用手机端');
  await expect(notice.locator('p')).toHaveText(
    '店长巡检请在手机端完成，Web 端不提供操作页面。',
  );
  await expect(notice.getByRole('button')).toHaveCount(0);
  await expect(page.locator('.fw-console')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /^通知/ })).toBeVisible();

  const visualReports: Array<{ width: number; result: unknown }> = [];
  const names = await tokenNames();
  for (const width of [1440, 1024, 769, 767]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
    });
    await page.mouse.move(5, 890);
    await page.waitForTimeout(150);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBe(0);
    await fw060Shot(page, `t04-notice-${width}.png`);
    const palette = toHexList(await page.evaluate(resolveTokens, names));
    const result = (await page.evaluate(visualCheck, {
      headingFontSource: 'WenKai|文楷',
      headingMinWeight: 500,
      minTouch: 0,
      palette,
      max: 8,
    })) as Record<string, unknown>;
    visualReports.push({ width, result });
    console.log(`[visual-check ${width}] ${JSON.stringify(result)}`);
  }
  await writeFile(
    path.join(fw060EvidenceDir, 't04-visual-check.json'),
    JSON.stringify(visualReports, null, 2),
  );

  // 头像菜单是共享组件，只截不改；顺带自测 Esc 关闭后焦点回触发器。
  await page.setViewportSize({ width: 1440, height: 900 });
  const menu = page.locator('.fw-sidebar-user').first();
  const summary = menu.locator('summary');
  await summary.click();
  await expect(menu).toHaveJSProperty('open', true);
  await page.mouse.move(5, 890);
  await fw060Shot(page, 't04-account-menu-1440.png');
  await page.keyboard.press('Escape');
  await expect(menu).toHaveJSProperty('open', false);
  await expect(summary).toBeFocused();
  await page.close();
});

const adminSitesRoute = '**/api/admin/sites';
const adminUsersRoute = '**/api/admin/users';

async function fw061Shot(page: Page, name: string) {
  await settleWeb(page);
  await page.screenshot({
    path: path.join(fw061EvidenceDir, name),
    animations: 'disabled',
  });
}

/** 四档典型一天：页面级不横滚，逐档截图并跑 visual-check。 */
async function fw061FourWidths(
  page: Page,
  prefix: string,
  check?: (width: number) => Promise<void>,
) {
  const names = await tokenNames();
  const reports: Array<{ width: number; result: unknown }> = [];
  for (const width of [1440, 1024, 769, 767]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
    });
    await page.mouse.move(5, 890);
    await page.waitForTimeout(150);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBe(0);
    await check?.(width);
    await fw061Shot(page, `${prefix}-typical-${width}.png`);
    const result = await fw060VisualCheck(page, names);
    reports.push({ width, result });
    console.log(`[visual-check ${prefix} ${width}] ${JSON.stringify(result)}`);
  }
  await writeFile(
    path.join(fw061EvidenceDir, `${prefix}-visual-check.json`),
    JSON.stringify(reports, null, 2),
  );
  await page.setViewportSize({ width: 1440, height: 900 });
}

async function openConsoleSection(page: Page, label: string) {
  await page
    .getByLabel('控制台导航')
    .getByRole('button', { name: label, exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: label, exact: true }),
  ).toBeVisible();
}

/** 换到别的分区再回来，让页面重新挂载并走首次加载。 */
async function reopenSection(page: Page, label: string) {
  await openConsoleSection(page, '今日视图');
  await openConsoleSection(page, label);
}

const forbiddenAdmin = (route: Route) =>
  route.fulfill({
    status: 403,
    json: { message: '当前账号没有权限执行此操作。' },
  });

test('FW-061 T01 门店与人员管理特有状态与四档 visual-check', async ({
  page,
  browser,
}) => {
  test.skip(
    process.env.FW061_WEB_SCREENSHOTS !== '1',
    'FW-061 T01 截图取证专用。',
  );
  test.setTimeout(30 * 60_000);
  await mkdir(fw061EvidenceDir, { recursive: true });
  // 两页不依赖巡检数据；只建演示商家（3 店、3 店长、1 管理员），状态在页面上操作出来。
  const { demo } = await openDemo(browser);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${webUrl}/login`);
  await page.getByLabel('登录名', { exact: true }).fill(loginName('admin'));
  await page.getByLabel('密码', { exact: true }).fill(demoPassword);
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await dashboardReady(page);
  await fw061Users(page, demo.request);
  await fw061Sites(page, demo.request);
});
async function fw061Users(page: Page, request: APIRequestContext) {
  await openConsoleSection(page, '人员管理');
  await expect(page.getByText('正在加载账号…')).toHaveCount(0);
  await expect(page.getByRole('table')).toBeVisible();

  // 创建一位店长 → 待首次改密（顺带截提交中）；停用林嘉言 → 已停用；其余启用。
  const newManager = `fw061.manager.${Date.now()}@example.test`;
  await page.getByLabel('昵称', { exact: true }).fill('沈知夏');
  await page.getByLabel('登录名（手机号或邮箱）').fill(newManager);
  await page
    .getByRole('combobox', { name: '门店', exact: true })
    .selectOption({ label: 'QH-001 · 梧桐路店' });
  await page.getByLabel('初始密码').fill('fw061-initial');
  const createHold = holdRoute();
  const holdPost = (route: Route) =>
    route.request().method() === 'POST'
      ? createHold.handler(route)
      : route.continue();
  await page.route(adminUsersRoute, holdPost);
  await page.getByRole('button', { name: '创建店长' }).click();
  await expect(page.getByRole('button', { name: '创建店长' })).toBeDisabled();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't01-users-create-submitting-1440.png');
  await expect.poll(createHold.held).toBe(true);
  createHold.release();
  await page.unroute(adminUsersRoute, holdPost);
  await expect(
    page.getByRole('row').filter({ hasText: newManager }),
  ).toContainText('待首次改密');

  const linRow = page.getByRole('row').filter({ hasText: loginName('QH-003') });
  page.once('dialog', (dialog) => dialog.accept());
  await linRow.getByRole('button', { name: '停用' }).click();
  await expect(linRow).toContainText('已停用');
  const users = (await (
    await request.get(`${apiBase}/admin/users`)
  ).json()) as Array<{ disabled: boolean; mustChangePassword: boolean }>;
  console.log(
    `[users] rows=${users.length} disabled=${users.filter((user) => user.disabled).length} mustChange=${users.filter((user) => user.mustChangePassword).length}`,
  );
  const table = page.getByRole('table');
  for (const text of ['启用', '已停用', '待首次改密'])
    await expect(table.getByText(text, { exact: true }).first()).toBeVisible();

  await fw061FourWidths(page, 't01-users', async () => {
    const position = await page.evaluate(() => {
      const cell = document.querySelector(
        '.fw-users-table tbody td:first-child',
      );
      return cell ? getComputedStyle(cell).position : null;
    });
    expect(position).toBe('sticky');
    // 记录操作列最右按钮是否落在表格容器可视区内（visual.md：窄档操作要不要横滑）。
    const actions = await page.evaluate(() => {
      const element = document.querySelector('.fw-users-table');
      const container = element?.parentElement;
      const buttons = element?.querySelectorAll(
        'tbody tr td:last-child button',
      );
      if (!container || !buttons?.length) return null;
      const box = container.getBoundingClientRect();
      const right = Math.max(
        ...[...buttons].map((button) => button.getBoundingClientRect().right),
      );
      return {
        maxScroll: container.scrollWidth - container.clientWidth,
        actionsVisible: right <= box.right + 1,
      };
    });
    console.log(
      `[users actions ${page.viewportSize()?.width}] ${JSON.stringify(actions)}`,
    );
  });

  // 767：表内横滚到最右，首列仍吸在容器左缘（fw040:143-150 同口径）。
  await page.setViewportSize({ width: 767, height: 900 });
  await page.mouse.move(5, 890);
  const scrolled = await page.evaluate(() => {
    const element = document.querySelector('.fw-users-table');
    const container = element?.parentElement;
    const cell = element?.querySelector('tbody td:first-child');
    if (!(container instanceof HTMLElement) || !(cell instanceof HTMLElement))
      return null;
    container.scrollLeft = container.scrollWidth;
    return {
      maxScroll: container.scrollWidth - container.clientWidth,
      offset: Math.abs(
        cell.getBoundingClientRect().left -
          (container.getBoundingClientRect().left + container.clientLeft),
      ),
    };
  });
  console.log(`[users 767 scroll] ${JSON.stringify(scrolled)}`);
  expect(scrolled?.maxScroll ?? 0).toBeGreaterThan(0);
  expect(scrolled?.offset ?? 99).toBeLessThanOrEqual(1);
  await fw061Shot(page, 't01-users-scrolled-767.png');
  await page.evaluate(() => {
    const container = document.querySelector('.fw-users-table')?.parentElement;
    if (container) container.scrollLeft = 0;
  });
  await page.setViewportSize({ width: 1440, height: 900 });

  // 行内编辑：昵称 + 门店下拉。
  const zhouRow = page
    .getByRole('row')
    .filter({ hasText: loginName('QH-002') });
  await zhouRow.getByRole('button', { name: '编辑' }).click();
  await expect(page.getByLabel(`昵称 ${loginName('QH-002')}`)).toBeVisible();
  await expect(page.getByLabel(`门店 ${loginName('QH-002')}`)).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't01-users-inline-edit-1440.png');
  await zhouRow.getByRole('button', { name: '取消' }).click();

  // 校验错：重置密码的原生 prompt 不换，输入不足 8 位时页内报错。
  page.once('dialog', (dialog) => dialog.accept('1234'));
  await zhouRow.getByRole('button', { name: '重置密码' }).click();
  await expect(page.getByRole('alert')).toContainText('新密码至少需要 8 位。');
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't01-users-password-error-1440.png');

  // 首次加载：换分区回来时挂起账号接口。
  const loadHold = holdRoute();
  await page.route(adminUsersRoute, loadHold.handler);
  await reopenSection(page, '人员管理');
  await expect(page.locator('.fw-state[role="status"]')).toContainText(
    '正在加载账号…',
  );
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't01-users-loading-1440.png');
  await expect.poll(loadHold.held).toBe(true);
  loadHold.release();
  await page.unroute(adminUsersRoute, loadHold.handler);
  await expect(page.getByText('正在加载账号…')).toHaveCount(0);

  // 刷新中：保留表格，页头提示。
  const refreshHold = holdRoute();
  await page.route(adminUsersRoute, refreshHold.handler);
  await page.getByRole('button', { name: '刷新', exact: true }).click();
  await expect(page.locator('.fw-board__refreshing')).toBeVisible();
  await expect(table).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't01-users-refreshing-1440.png');
  await expect.poll(refreshHold.held).toBe(true);
  refreshHold.release();
  await page.unroute(adminUsersRoute, refreshHold.handler);
  await expect(page.getByText('正在加载账号…')).toHaveCount(0);

  // 空：账号接口返回空数组（规格：账号空态不配插画）。
  const empty = (route: Route) => route.fulfill({ json: [] });
  await page.route(adminUsersRoute, empty);
  await reopenSection(page, '人员管理');
  await expect(page.getByText('暂无账号')).toBeVisible();
  await expect(page.locator('.fw-empty-illustration')).toHaveCount(0);
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't01-users-empty-1440.png');
  await page.unroute(adminUsersRoute, empty);

  // 出错：首次加载 403，只剩页头、错误横幅与创建表单。
  await page.route(adminUsersRoute, forbiddenAdmin);
  await reopenSection(page, '人员管理');
  await expect(page.getByRole('alert')).toContainText(
    '当前账号没有权限执行此操作。',
  );
  await expect(page.getByText('暂无账号')).toHaveCount(0);
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't01-users-error-1440.png');
  await page.unroute(adminUsersRoute, forbiddenAdmin);
}

async function fw061Sites(page: Page, request: APIRequestContext) {
  await openConsoleSection(page, '门店');
  await expect(page.getByText('正在加载门店…')).toHaveCount(0);
  await expect(page.getByRole('table')).toBeVisible();

  // 新建表单：空时提交禁用；提交中截一张；新店无店长 →「暂无店长」。
  const submit = page.getByRole('button', { name: '新建门店' });
  await expect(submit).toBeDisabled();
  await page.getByLabel('门店编码').fill('QH-004');
  await page.getByLabel('门店名称').fill('滨江天地店');
  const createHold = holdRoute();
  const holdPost = (route: Route) =>
    route.request().method() === 'POST'
      ? createHold.handler(route)
      : route.continue();
  await page.route(adminSitesRoute, holdPost);
  await submit.click();
  await expect(submit).toBeDisabled();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't01-sites-create-submitting-1440.png');
  await expect.poll(createHold.held).toBe(true);
  createHold.release();
  await page.unroute(adminSitesRoute, holdPost);
  const newRow = page.getByRole('row').filter({ hasText: 'QH-004' });
  await expect(newRow).toContainText('暂无店长');

  // 已停用：停用南湖店（原生 confirm 不换）。
  const nanhu = page.getByRole('row').filter({ hasText: 'QH-003' });
  page.once('dialog', (dialog) => dialog.accept());
  await nanhu.getByRole('button', { name: '停用' }).click();
  await expect(nanhu).toContainText('已停用');
  await expect(nanhu.getByRole('button', { name: '重新启用' })).toBeVisible();
  const sites = (await (
    await request.get(`${apiBase}/admin/sites`)
  ).json()) as Array<{ active: boolean; storeManagers: unknown[] }>;
  console.log(
    `[sites] rows=${sites.length} inactive=${sites.filter((site) => !site.active).length} noManager=${sites.filter((site) => site.storeManagers.length === 0).length}`,
  );

  // 表单不溢出（ui-foundation:61-71 同口径），四档典型一天。
  await fw061FourWidths(page, 't01-sites', async () => {
    const inside = await page.locator('.fw-site-form').evaluate((form) => {
      const box = form.getBoundingClientRect();
      return [...form.querySelectorAll('input,button')].every((control) => {
        const rect = control.getBoundingClientRect();
        return rect.left >= box.left - 1 && rect.right <= box.right + 1;
      });
    });
    expect(inside).toBe(true);
  });

  // 行内改名编辑态。
  await newRow.getByRole('button', { name: '改名' }).click();
  await expect(page.getByLabel('门店名称 QH-004')).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't01-sites-inline-rename-1440.png');
  await newRow.getByRole('button', { name: '取消' }).click();

  // 首次加载。
  const loadHold = holdRoute();
  await page.route(adminSitesRoute, loadHold.handler);
  await reopenSection(page, '门店');
  await expect(page.locator('.fw-state[role="status"]')).toContainText(
    '正在加载门店…',
  );
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't01-sites-loading-1440.png');
  await expect.poll(loadHold.held).toBe(true);
  loadHold.release();
  await page.unroute(adminSitesRoute, loadHold.handler);
  await expect(page.getByText('正在加载门店…')).toHaveCount(0);

  // 刷新中：保留表格，页头提示。
  const refreshHold = holdRoute();
  await page.route(adminSitesRoute, refreshHold.handler);
  await page.getByRole('button', { name: '刷新', exact: true }).click();
  await expect(page.locator('.fw-board__refreshing')).toBeVisible();
  await expect(page.getByRole('table')).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't01-sites-refreshing-1440.png');
  await expect.poll(refreshHold.held).toBe(true);
  refreshHold.release();
  await page.unroute(adminSitesRoute, refreshHold.handler);
  await expect(page.getByText('正在加载门店…')).toHaveCount(0);

  // 空「暂无门店」+ 清单加号插画。
  const empty = (route: Route) => route.fulfill({ json: [] });
  await page.route(adminSitesRoute, empty);
  await reopenSection(page, '门店');
  await expect(page.getByText('暂无门店')).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't01-sites-empty-1440.png');
  await page.unroute(adminSitesRoute, empty);

  // 出错：首次加载 403。
  await page.route(adminSitesRoute, forbiddenAdmin);
  await reopenSection(page, '门店');
  await expect(page.getByRole('alert')).toContainText(
    '当前账号没有权限执行此操作。',
  );
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't01-sites-error-1440.png');
  await page.unroute(adminSitesRoute, forbiddenAdmin);
}

const adminTemplatesRoute = '**/api/admin/templates';
const adminTemplateRoute = '**/api/admin/templates/*';
const adminStandardsRoute = '**/api/admin/ai-standards';
const adminStandardRoute = '**/api/admin/ai-standards/*';

/** 保存修改必须在每档首屏内（fw040-responsive:117-128 同一断言）。 */
async function expectSaveInFirstScreen(page: Page) {
  const bounds = await page
    .getByRole('button', { name: '保存修改', exact: true })
    .boundingBox();
  expect(bounds, '保存修改应有可见位置').not.toBeNull();
  expect(bounds!.y).toBeGreaterThanOrEqual(0);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(900);
}

async function scrollMainTop(page: Page) {
  await page.locator('#main').evaluate((main) => {
    main.scrollTop = 0;
  });
}

async function templatesReady(page: Page) {
  await expect(page.getByText('正在加载模板…')).toHaveCount(0);
  await expect(page.getByLabel('模板名称')).toBeVisible();
}

/** 只改响应体：在真实列表后追加 / 替换为构造的模板。 */
function patchTemplates(
  patch: (
    all: Array<Record<string, unknown>>,
  ) => Array<Record<string, unknown>>,
) {
  return async (route: Route) => {
    if (route.request().method() !== 'GET') return route.continue();
    const response = await route.fetch();
    const all = (await response.json()) as Array<Record<string, unknown>>;
    await route.fulfill({ response, json: patch(all) });
  };
}

test('FW-061 T02 模板与 AI 审核标准特有状态与四档 visual-check', async ({
  page,
  browser,
}) => {
  test.skip(
    process.env.FW061_WEB_SCREENSHOTS !== '1',
    'FW-061 T02 截图取证专用。',
  );
  test.setTimeout(30 * 60_000);
  await mkdir(fw061EvidenceDir, { recursive: true });
  // 两页只依赖演示商家的 7 个模板与 4 个审核标准，不跑巡检日。
  await openDemo(browser);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${webUrl}/login`);
  await page.getByLabel('登录名', { exact: true }).fill(loginName('admin'));
  await page.getByLabel('密码', { exact: true }).fill(demoPassword);
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await dashboardReady(page);
  await fw061Templates(page);
  await fw061Standards(page);
});
async function fw061Templates(page: Page) {
  // 加载：挂起模板列表请求，重进分区。
  await openConsoleSection(page, '模板');
  await templatesReady(page);
  const loadHold = holdRoute();
  await page.route(adminTemplatesRoute, loadHold.handler);
  await reopenSection(page, '模板');
  await expect(page.getByText('正在加载模板…')).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-templates-loading-1440.png');
  await expect.poll(loadHold.held).toBe(true);
  loadHold.release();
  await page.unroute(adminTemplatesRoute, loadHold.handler);
  await templatesReady(page);

  // 典型：编辑第一个已有模板（开店与安全巡查，3 项）。
  await expect(
    page.getByRole('button', { name: '开店与安全巡查 3 项', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await fw061FourWidths(page, 't02-templates', async () => {
    await expectSaveInFirstScreen(page);
  });

  // 新建：空名称、一项空检查项，按钮为「创建模板」「取消」。
  await page.getByRole('button', { name: '新建模板', exact: true }).click();
  await expect(
    page.getByRole('button', { name: '创建模板', exact: true }),
  ).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-templates-new-1440.png');
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await templatesReady(page);

  // 启用 AI 关：标准下拉可不选。
  await page.getByLabel('启用 AI', { exact: true }).uncheck();
  await page.getByLabel('AI 审核标准', { exact: true }).selectOption('');
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-templates-ai-off-1440.png');

  // 最少照片 0：说明文字「为 0 时不拍照，提交时必须填写备注」常显。
  await page.getByLabel('检查项 1 最少照片张数').fill('0');
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-templates-photo-zero-1440.png');

  // 校验错一：名称只填空格（绕过浏览器 required，走页面自己的校验文案）。
  await page.getByLabel('模板名称').fill('   ');
  await page.getByRole('button', { name: '保存修改', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(
    '请填写模板名称和检查项标题。',
  );
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-templates-error-required-1440.png');

  // 校验错二：启用 AI 但不选标准（表单关掉浏览器校验，只为显示页面文案）。
  await page.getByLabel('模板名称').fill('开店与安全巡查');
  await page.getByLabel('启用 AI', { exact: true }).check();
  await page.locator('form').evaluate((form) => {
    (form as HTMLFormElement).noValidate = true;
  });
  await page.getByRole('button', { name: '保存修改', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(
    '启用 AI 时必须选择审核标准。',
  );
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-templates-error-standard-1440.png');

  // 保存中：挂起 PUT，截「正在保存配置…」，放行后截成功「模板已保存。」。
  await reopenSection(page, '模板');
  await templatesReady(page);
  const saveHold = holdRoute();
  await page.route(adminTemplateRoute, saveHold.handler);
  await page.getByRole('button', { name: '保存修改', exact: true }).click();
  await expect(page.getByText('正在保存配置…')).toBeVisible();
  // 点保存时滚动区会把吸附按钮滚进视口，截图前回到顶部，让提示与按钮同屏。
  await scrollMainTop(page);
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-templates-saving-1440.png');
  await expect.poll(saveHold.held).toBe(true);
  saveHold.release();
  await page.unroute(adminTemplateRoute, saveHold.handler);
  await expect(page.getByText('模板已保存。')).toBeVisible();
  // 点保存时滚动区会把吸附按钮滚进视口，截图前回到顶部，让提示与按钮同屏。
  await scrollMainTop(page);
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-templates-saved-1440.png');

  // 快捷配置：咖啡店，成功提示同时报出模板与审核标准两个对象。
  await page.getByRole('button', { name: '咖啡店', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: '已生成模板「' }),
  ).toContainText('和审核标准「');
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-templates-quick-setup-1440.png');

  // 检查项很多：第一个模板换成 14 项，滚到中段，保存操作仍贴在可视底部。
  const many = patchTemplates((all) =>
    all.map((template, index) =>
      index === 0
        ? {
            ...template,
            items: Array.from({ length: 14 }, (_, i) => ({
              id: `fw061-many-${i}`,
              position: i + 1,
              title: `巡检项 ${i + 1}`,
              minPhotoCount: i % 4 === 3 ? 0 : 1,
              critical: i % 5 === 1,
              acceptanceCriteria: '拍清全貌，确认摆放整齐、无遮挡。',
            })),
          }
        : template,
    ),
  );
  await page.route(adminTemplatesRoute, many);
  await reopenSection(page, '模板');
  await templatesReady(page);
  await expect(page.getByLabel('检查项 14 标题')).toHaveValue('巡检项 14');
  await page.locator('#main').evaluate((main) => {
    main.scrollTop = (main.scrollHeight - main.clientHeight) / 2;
  });
  await expectSaveInFirstScreen(page);
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-templates-many-items-1440.png');
  await page.unroute(adminTemplatesRoute, many);

  // 检查项 0 项：接口给出空清单时编辑区只剩「添加检查项」。
  const none = patchTemplates((all) =>
    all.map((template, index) =>
      index === 0 ? { ...template, items: [] } : template,
    ),
  );
  await page.route(adminTemplatesRoute, none);
  await reopenSection(page, '模板');
  await templatesReady(page);
  await expect(page.getByLabel('检查项 1 标题')).toHaveCount(0);
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-templates-zero-items-1440.png');
  await page.unroute(adminTemplatesRoute, none);

  // 无可用标准：标准列表为空时的提示。
  const noStandards = (route: Route) =>
    route.request().method() === 'GET'
      ? route.fulfill({ json: [] })
      : route.continue();
  await page.route(adminStandardsRoute, noStandards);
  await reopenSection(page, '模板');
  await templatesReady(page);
  await expect(
    page.getByText(
      '暂无审核标准，请先到「AI 审核标准」创建，或使用上方快捷配置。',
    ),
  ).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-templates-no-standards-1440.png');

  // 空：模板也为空，左列表插画与文案，无编辑区。
  const emptyTemplates = (route: Route) =>
    route.request().method() === 'GET'
      ? route.fulfill({ json: [] })
      : route.continue();
  await page.route(adminTemplatesRoute, emptyTemplates);
  await reopenSection(page, '模板');
  await expect(
    page.getByText('暂无模板，可新建或使用快捷配置。'),
  ).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-templates-empty-1440.png');
  await page.unroute(adminTemplatesRoute, emptyTemplates);
  await page.unroute(adminStandardsRoute, noStandards);
}

async function standardsReady(page: Page) {
  await expect(page.getByText('正在加载审核标准…')).toHaveCount(0);
  await expect(page.getByLabel('标准名称')).toBeVisible();
}

async function fw061Standards(page: Page) {
  // 加载：挂起标准列表请求，重进分区。
  await openConsoleSection(page, 'AI 审核标准');
  await standardsReady(page);
  const loadHold = holdRoute();
  await page.route(adminStandardsRoute, loadHold.handler);
  await reopenSection(page, 'AI 审核标准');
  await expect(page.getByText('正在加载审核标准…')).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-standards-loading-1440.png');
  await expect.poll(loadHold.held).toBe(true);
  loadHold.release();
  await page.unroute(adminStandardsRoute, loadHold.handler);
  await standardsReady(page);

  // 典型：编辑第一个已有标准（列表含演示的 4 个与模板页快捷配置生成的 1 个）。
  await expect(
    page.getByRole('button', { name: '货架陈列与缺货', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await fw061FourWidths(page, 't02-standards', async () => {
    await expect(
      page.getByRole('button', { name: '保存修改', exact: true }),
    ).toBeVisible();
  });

  // 新建：空名称与空提示词，「创建标准」「取消」。
  await page.getByRole('button', { name: '新建标准', exact: true }).click();
  await expect(
    page.getByRole('button', { name: '创建标准', exact: true }),
  ).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-standards-new-1440.png');
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await standardsReady(page);

  // 提示词接近 4000 字：文本域内滚动，页面不横滚。
  const longPrompt = '看货架正面与端架，确认商品补齐、价签对应、无连续空位；'
    .repeat(150)
    .slice(0, 3990);
  await page.getByLabel('提示词').fill(longPrompt);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBe(0);
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-standards-long-prompt-1440.png');

  // 校验错：名称只填空格，「请输入标准名称。」且名称框 aria-invalid。
  await page.getByLabel('标准名称').fill('   ');
  await page.getByRole('button', { name: '保存修改', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('请输入标准名称。');
  await expect(page.getByLabel('标准名称')).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-standards-error-1440.png');

  // 保存中与保存成功：重进恢复原值后挂起 PUT。
  await reopenSection(page, 'AI 审核标准');
  await standardsReady(page);
  const saveHold = holdRoute();
  await page.route(adminStandardRoute, saveHold.handler);
  await page.getByRole('button', { name: '保存修改', exact: true }).click();
  await expect(page.getByText('正在保存审核标准…')).toBeVisible();
  // 点保存时滚动区会把吸附按钮滚进视口，截图前回到顶部，让提示与按钮同屏。
  await scrollMainTop(page);
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-standards-saving-1440.png');
  await expect.poll(saveHold.held).toBe(true);
  saveHold.release();
  await page.unroute(adminStandardRoute, saveHold.handler);
  await expect(page.getByText('审核标准已保存。')).toBeVisible();
  // 点保存时滚动区会把吸附按钮滚进视口，截图前回到顶部，让提示与按钮同屏。
  await scrollMainTop(page);
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-standards-saved-1440.png');

  // 空：「暂无审核标准」+ 插画。
  const empty = (route: Route) =>
    route.request().method() === 'GET'
      ? route.fulfill({ json: [] })
      : route.continue();
  await page.route(adminStandardsRoute, empty);
  await reopenSection(page, 'AI 审核标准');
  await expect(page.getByText('暂无审核标准')).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't02-standards-empty-1440.png');
  await page.unroute(adminStandardsRoute, empty);
}
const adminSchedulesRoute = '**/api/admin/schedules';
const adminScheduleRoute = '**/api/admin/schedules/*';
const adminSiteSchedulesRoute = '**/api/admin/site-schedules';
const adminSiteSkipsRoute = '**/api/admin/site-schedules/skips';
const adminSiteSkipRoute = '**/api/admin/site-schedules/skips/*';

const getOnly = (json: unknown) => (route: Route) =>
  route.request().method() === 'GET'
    ? route.fulfill({ json })
    : route.continue();

/** 只量弹层：隐藏 #root，避免遮罩下的页面内容被算成重叠（FW-060 T03 的坑）。 */
async function fw061DialogCheck(page: Page, file: string) {
  const names = await tokenNames();
  await page.evaluate(() => {
    document.getElementById('root')!.style.visibility = 'hidden';
  });
  const result = await fw060VisualCheck(page, names);
  await page.evaluate(() => {
    document.getElementById('root')!.style.visibility = '';
  });
  console.log(`[visual-check ${file}] ${JSON.stringify(result)}`);
  await writeFile(
    path.join(fw061EvidenceDir, file),
    JSON.stringify([{ width: 1440, result }], null, 2),
  );
}

/** ConfirmDeleteDialog：焦点进安全项「取消」，Esc 关闭后焦点回触发按钮。 */
async function expectDialogFocusCycle(
  page: Page,
  trigger: ReturnType<Page['getByRole']>,
) {
  await trigger.click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole('button', { name: '取消', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  // 再开一次，点「取消」关闭，焦点同样回到触发按钮。
  await trigger.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: '取消', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
}

async function schedulesReady(page: Page) {
  await expect(page.getByText('正在加载日程方案…')).toHaveCount(0);
  await expect(page.getByLabel('方案名称')).toBeVisible();
}

async function siteSchedulesReady(page: Page) {
  await expect(page.getByText('正在加载门店安排…')).toHaveCount(0);
  await expect(page.getByRole('table')).toBeVisible();
}

test('FW-061 T03 日程方案与门店日程安排特有状态与四档 visual-check', async ({
  page,
  browser,
}) => {
  test.skip(
    process.env.FW061_WEB_SCREENSHOTS !== '1',
    'FW-061 T03 截图取证专用。',
  );
  test.setTimeout(30 * 60_000);
  await mkdir(fw061EvidenceDir, { recursive: true });
  // 两页只依赖演示商家的 2 个方案（7 天 × 7 任务）与 3 店选用、1 个跳过区间，不跑巡检日。
  const { demo } = await openDemo(browser);
  // 门店日程的业务态在接口上造出来：QH-004 未选用方案，QH-001 多 2 个区间，QH-003 停用。
  await send(
    demo.request,
    'post',
    '/admin/sites',
    { code: 'QH-004', name: '滨江天地店' },
    201,
  );
  await send(
    demo.request,
    'post',
    '/admin/site-schedules/skips',
    {
      siteIds: [demo.siteIds['QH-001']],
      startsOn: '2027-01-28',
      endsOn: '2027-02-03',
      note: '春节闭店，节后第一天恢复巡检',
    },
    201,
  );
  await send(
    demo.request,
    'post',
    '/admin/site-schedules/skips',
    {
      siteIds: [demo.siteIds['QH-001']],
      startsOn: '2026-12-08',
      endsOn: '2026-12-08',
      note: null,
    },
    201,
  );
  await send(demo.request, 'patch', `/admin/sites/${demo.siteIds['QH-003']}`, {
    active: false,
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${webUrl}/login`);
  await page.getByLabel('登录名', { exact: true }).fill(loginName('admin'));
  await page.getByLabel('密码', { exact: true }).fill(demoPassword);
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await dashboardReady(page);
  await fw061Schedules(page);
  await fw061SiteSchedules(page, demo.request);
});

async function fw061Schedules(page: Page) {
  // 加载：挂起方案列表请求，重进分区。
  await openConsoleSection(page, '日程方案');
  await schedulesReady(page);
  const loadHold = holdRoute();
  await page.route(adminSchedulesRoute, loadHold.handler);
  await reopenSection(page, '日程方案');
  await expect(page.getByText('正在加载日程方案…')).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-schedules-loading-1440.png');
  await expect.poll(loadHold.held).toBe(true);
  loadHold.release();
  await page.unroute(adminSchedulesRoute, loadHold.handler);
  await schedulesReady(page);

  // 典型：编辑第一个方案「日常七时窗」（7 天 × 7 任务，全站最长的一页）。
  await expect(
    page.getByRole('button', { name: '日常七时窗 7 天启用', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.getByLabel('周日任务 7任务名', { exact: true }),
  ).toHaveValue('闭店检查');
  await fw061FourWidths(page, 't03-schedules', async () => {
    await expectSaveInFirstScreen(page);
  });

  // 某天停用：周一关掉，任务保留但置灰，显示「已停用」。
  await page.getByLabel('周一启用', { exact: true }).uncheck();
  await expect(
    page.getByRole('group', { name: '周一', exact: true }),
  ).toContainText('已停用');
  await expect(
    page.getByLabel('周一任务 1任务名', { exact: true }),
  ).toBeDisabled();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-schedules-day-off-1440.png');

  // 次日结束：周二最后一条结束改到 00:30，标记换成「次日结束」；滚到该任务。
  await page.getByLabel('周一启用', { exact: true }).check();
  await page.getByLabel('周二任务 7结束时刻', { exact: true }).fill('00:30');
  const tuesday = page.getByRole('group', { name: '周二', exact: true });
  await expect(tuesday).toContainText('次日结束');
  await page
    .getByLabel('周二任务 7结束时刻', { exact: true })
    .evaluate((input) => input.scrollIntoView({ block: 'center' }));
  await expectSaveInFirstScreen(page);
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-schedules-overnight-1440.png');

  // 新建：七天都启用、都没有任务（「这天暂无任务。」），按钮为「创建方案」「取消」。
  await page.getByRole('button', { name: '新建方案', exact: true }).click();
  await expect(
    page.getByRole('button', { name: '创建方案', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('这天暂无任务。', { exact: true })).toHaveCount(
    7,
  );
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-schedules-new-1440.png');

  // 某天 0 任务两种文案：周一停用 →「这天不安排任务。」，其余「这天暂无任务。」。
  await page.getByLabel('周一启用', { exact: true }).uncheck();
  await expect(page.getByText('这天不安排任务。', { exact: true })).toHaveCount(
    1,
  );
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-schedules-empty-days-1440.png');

  // 校验错：名称只填空格，周二添加一条空任务（关掉浏览器校验，走页面文案）。
  await page.getByLabel('方案名称', { exact: true }).fill('   ');
  await page
    .getByRole('group', { name: '周二', exact: true })
    .getByRole('button', { name: '添加任务', exact: true })
    .click();
  await page.locator('form').evaluate((form) => {
    (form as HTMLFormElement).noValidate = true;
  });
  await page.getByRole('button', { name: '创建方案', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(
    '请填写方案名称，并为每条任务选择模板、开始与结束时刻。',
  );
  await scrollMainTop(page);
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-schedules-error-1440.png');
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await schedulesReady(page);

  // 保存中与保存成功：重进恢复原值后挂起 PUT。
  await reopenSection(page, '日程方案');
  await schedulesReady(page);
  const saveHold = holdRoute();
  await page.route(adminScheduleRoute, saveHold.handler);
  await page.getByRole('button', { name: '保存修改', exact: true }).click();
  await expect(page.getByText('正在保存日程配置…')).toBeVisible();
  await scrollMainTop(page);
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-schedules-saving-1440.png');
  await expect.poll(saveHold.held).toBe(true);
  saveHold.release();
  await page.unroute(adminScheduleRoute, saveHold.handler);
  await expect(page.getByText('日程方案已保存。')).toBeVisible();
  await scrollMainTop(page);
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-schedules-saved-1440.png');

  // 删除确认：焦点进「取消」、Esc 与取消都回到「删除方案」。
  const removeButton = page.getByRole('button', {
    name: '删除方案',
    exact: true,
  });
  await expectDialogFocusCycle(page, removeButton);
  await removeButton.click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('删除日程方案');
  await expect(dialog).toContainText('确定删除「日常七时窗」吗？');
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-schedules-delete-dialog-1440.png');
  await fw061DialogCheck(page, 't03-schedules-dialog-visual-check.json');

  // 删除中与删除受限：方案被两家门店选用，接口拒绝，弹窗内与页面同时给出原因。
  const deleteHold = holdRoute();
  const holdDelete = (route: Route) =>
    route.request().method() === 'DELETE'
      ? deleteHold.handler(route)
      : route.continue();
  await page.route(adminScheduleRoute, holdDelete);
  await dialog.getByRole('button', { name: '确认删除', exact: true }).click();
  await expect(
    dialog.getByRole('button', { name: '正在删除…', exact: true }),
  ).toBeDisabled();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-schedules-deleting-1440.png');
  await expect.poll(deleteHold.held).toBe(true);
  deleteHold.release();
  await page.unroute(adminScheduleRoute, holdDelete);
  await expect(dialog.getByRole('alert')).toContainText('不能删除');
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-schedules-delete-blocked-1440.png');
  await dialog.getByRole('button', { name: '取消', exact: true }).click();
  await expect(dialog).toHaveCount(0);

  // 无可用模板：模板列表为空时编辑区上方的提示，「添加任务」不可用。
  const noTemplates = getOnly([]);
  await page.route(adminTemplatesRoute, noTemplates);
  await reopenSection(page, '日程方案');
  await schedulesReady(page);
  await expect(
    page.getByText('暂无模板，请先到「模板」页创建，再添加任务。'),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: '添加任务', exact: true }).first(),
  ).toBeDisabled();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-schedules-no-templates-1440.png');
  await page.unroute(adminTemplatesRoute, noTemplates);

  // 空：没有方案时插画与文案，无列表和编辑区。
  const empty = getOnly([]);
  await page.route(adminSchedulesRoute, empty);
  await reopenSection(page, '日程方案');
  await expect(
    page.getByText('暂无日程方案，点击「新建方案」开始配置。'),
  ).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-schedules-empty-1440.png');
  await page.unroute(adminSchedulesRoute, empty);
}

async function fw061SiteSchedules(page: Page, request: APIRequestContext) {
  // 加载：挂起门店安排请求，重进分区。
  await openConsoleSection(page, '门店日程安排');
  await siteSchedulesReady(page);
  const loadHold = holdRoute();
  await page.route(adminSiteSchedulesRoute, loadHold.handler);
  await reopenSection(page, '门店日程安排');
  await expect(page.getByText('正在加载门店安排…')).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-site-schedules-loading-1440.png');
  await expect.poll(loadHold.held).toBe(true);
  loadHold.release();
  await page.unroute(adminSiteSchedulesRoute, loadHold.handler);
  await siteSchedulesReady(page);
  const sites = (await (
    await request.get(`${apiBase}/admin/site-schedules`)
  ).json()) as Array<{
    active: boolean;
    scheduleId: string | null;
    skippedRanges: unknown[];
  }>;
  console.log(
    `[site-schedules] rows=${sites.length} inactive=${sites.filter((site) => !site.active).length} unassigned=${sites.filter((site) => !site.scheduleId).length} ranges=${sites.map((site) => site.skippedRanges.length).join('/')}`,
  );

  // 已选 0：两组批量按钮都不可用；行内含未选用方案、停用门店、无区间与多区间。
  const qh1 = page.getByRole('row').filter({ hasText: 'QH-001' });
  await expect(qh1.getByRole('button', { name: /^删除 QH-001/ })).toHaveCount(
    3,
  );
  await expect(
    page.getByRole('row').filter({ hasText: 'QH-004' }),
  ).toContainText('未选用方案');
  await expect(
    page.getByRole('row').filter({ hasText: 'QH-003' }),
  ).toContainText('已停用');
  await expect(
    page.getByRole('button', { name: '应用方案', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: '添加跳过日期', exact: true }),
  ).toBeDisabled();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-site-schedules-none-selected-1440.png');

  // 典型：勾选两家（QH-002、QH-004）后的四档。
  await page.getByLabel('选择门店 QH-002', { exact: true }).check();
  await page.getByLabel('选择门店 QH-004', { exact: true }).check();
  await expect(page.getByText('已选择 2 家门店。')).toBeVisible();
  await expect(
    page.getByRole('button', { name: '应用方案', exact: true }),
  ).toBeEnabled();
  await fw061FourWidths(page, 't03-site-schedules', async (width) => {
    // #main 可纵向滚动（fw040:428-441 同一口径）。
    const main = page.locator('#main');
    await expect(main).toHaveCSS('overflow-y', 'auto');
    const inScroll = await page.evaluate(() => {
      const button = Array.from(document.querySelectorAll('button')).find(
        (entry) => entry.textContent?.trim() === '删除',
      );
      const box = button?.closest('.overflow-x-auto');
      return box ? box.scrollWidth - box.clientWidth : -1;
    });
    console.log(`[site-schedules ${width}] tableScroll=${inScroll}`);
  });

  // 全选：表头勾选后已选 N = 全部门店。
  await page.getByLabel('选择全部门店', { exact: true }).check();
  await expect(page.getByText(`已选择 ${sites.length} 家门店。`)).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-site-schedules-all-selected-1440.png');
  await page.getByLabel('选择全部门店', { exact: true }).uncheck();

  // 批量选用方案 busy：挂起 PUT，只有「应用方案」显示忙碌；放行后成功提示。
  await page.getByLabel('选择门店 QH-004', { exact: true }).check();
  await page
    .getByRole('combobox', { name: '选用方案', exact: true })
    .selectOption({ label: '早班延长巡检' });
  const assignHold = holdRoute();
  await page.route(adminSiteSchedulesRoute, assignHold.handler);
  await page.getByRole('button', { name: '应用方案', exact: true }).click();
  await expect(page.getByText('正在更新门店安排…')).toBeVisible();
  await expect(
    page.getByRole('button', { name: '应用方案', exact: true }),
  ).toHaveAttribute('aria-busy', 'true');
  await expect(
    page.getByRole('button', { name: '添加跳过日期', exact: true }),
  ).not.toHaveAttribute('aria-busy', 'true');
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-site-schedules-assign-busy-1440.png');
  await expect.poll(assignHold.held).toBe(true);
  assignHold.release();
  await page.unroute(adminSiteSchedulesRoute, assignHold.handler);
  await expect(
    page.getByRole('status').filter({ hasText: '已为 1 家门店更新方案。' }),
  ).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-site-schedules-assigned-1440.png');

  // 日期校验错：结束早于开始（去掉 min 与浏览器校验，走页面文案）。
  await page.getByLabel('跳过开始日期', { exact: true }).fill('2026-12-20');
  await page.getByLabel('跳过结束日期', { exact: true }).evaluate((input) => {
    input.removeAttribute('min');
    (input.closest('form') as HTMLFormElement).noValidate = true;
  });
  await page.getByLabel('跳过结束日期', { exact: true }).fill('2026-12-18');
  await page.getByRole('button', { name: '添加跳过日期', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(
    '请选择有效的起止日期，结束日期不能早于开始日期。',
  );
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-site-schedules-date-error-1440.png');

  // 批量添加跳过日期 busy 与成功。
  await page.getByLabel('跳过结束日期', { exact: true }).fill('2026-12-21');
  await page.getByLabel('跳过备注（可选）', { exact: true }).fill('门店盘点');
  const skipHold = holdRoute();
  await page.route(adminSiteSkipsRoute, skipHold.handler);
  await page.getByRole('button', { name: '添加跳过日期', exact: true }).click();
  await expect(
    page.getByRole('button', { name: '添加跳过日期', exact: true }),
  ).toHaveAttribute('aria-busy', 'true');
  await expect(
    page.getByRole('button', { name: '应用方案', exact: true }),
  ).not.toHaveAttribute('aria-busy', 'true');
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-site-schedules-skips-busy-1440.png');
  await expect.poll(skipHold.held).toBe(true);
  skipHold.release();
  await page.unroute(adminSiteSkipsRoute, skipHold.handler);
  await expect(
    page.getByRole('status').filter({ hasText: '已为 1 家门店添加跳过日期。' }),
  ).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-site-schedules-skips-added-1440.png');

  // 删除区间确认：焦点进「取消」，Esc 与取消都回到该行「删除」；再截弹窗。
  const removeRange = page.getByRole('button', {
    name: '删除 QH-004 的跳过区间 2026-12-20 至 2026-12-21',
    exact: true,
  });
  await expectDialogFocusCycle(page, removeRange);
  await removeRange.click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('删除跳过区间');
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-site-schedules-delete-dialog-1440.png');
  await fw061DialogCheck(page, 't03-site-schedules-dialog-visual-check.json');
  await dialog.getByRole('button', { name: '确认删除', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole('status').filter({ hasText: '跳过日期区间已删除。' }),
  ).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-site-schedules-range-deleted-1440.png');

  // 无方案：方案列表为空时批量区一的提示。
  const noSchedules = getOnly([]);
  await page.route(adminSchedulesRoute, noSchedules);
  await reopenSection(page, '门店日程安排');
  await siteSchedulesReady(page);
  await expect(
    page.getByText('暂无方案，请先到「日程方案」页创建。'),
  ).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-site-schedules-no-schedules-1440.png');
  await page.unroute(adminSchedulesRoute, noSchedules);

  // 空：没有门店时的文案（现状无插画，记待定不加）。
  const noSites = getOnly([]);
  await page.route(adminSiteSchedulesRoute, noSites);
  await reopenSection(page, '门店日程安排');
  await expect(
    page.getByText('暂无门店，请先到「门店」页创建。'),
  ).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't03-site-schedules-empty-1440.png');
  await page.unroute(adminSiteSchedulesRoute, noSites);
}

const meRoute = '**/api/me';
const meAvatarRoute = '**/api/me/avatar';

/** 只挂起指定方法的请求，其余直接放行。 */
function holdMethod(method: string) {
  const hold = holdRoute();
  return {
    ...hold,
    handler: (route: Route) =>
      route.request().method() === method
        ? hold.handler(route)
        : route.continue(),
  };
}

async function openProfile(page: Page) {
  await page.locator('.fw-sidebar-user > summary').click();
  await page.getByRole('button', { name: '账户设置', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: '账户设置', exact: true }),
  ).toBeVisible();
}

/** 换到别的分区再从头像菜单进来，让账户设置重新挂载并走首次加载。 */
async function reopenProfile(page: Page) {
  await openConsoleSection(page, '今日视图');
  await openProfile(page);
}

/** 浏览器画布生成一张 160×160 的 PNG 头像，不往仓库放二进制文件。 */
async function avatarImage(page: Page) {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 160;
    const context = canvas.getContext('2d')!;
    const gradient = context.createLinearGradient(0, 0, 160, 160);
    gradient.addColorStop(0, '#91caff');
    gradient.addColorStop(1, '#1677ff');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 160, 160);
    context.fillStyle = '#ffffff';
    context.font = '72px sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('许', 80, 86);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  return Buffer.from(base64, 'base64');
}

test('FW-061 T04 账户设置特有状态与四档 visual-check', async ({
  page,
  browser,
}) => {
  test.skip(
    process.env.FW061_WEB_SCREENSHOTS !== '1',
    'FW-061 T04 截图取证专用。',
  );
  test.setTimeout(30 * 60_000);
  await mkdir(fw061EvidenceDir, { recursive: true });
  // 本页只依赖演示商家管理员本人资料（新建商家的管理员没有头像），不跑巡检日。
  await openDemo(browser);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${webUrl}/login`);
  await page.getByLabel('登录名', { exact: true }).fill(loginName('admin'));
  await page.getByLabel('密码', { exact: true }).fill(demoPassword);
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await dashboardReady(page);
  const profile = page.locator('section').filter({
    has: page.getByRole('heading', { name: '账户设置', exact: true }),
  });

  // 加载：挂起 /me，从头像菜单进入。
  const loadHold = holdRoute();
  await page.route(meRoute, loadHold.handler);
  await openProfile(page);
  await expect(page.getByText('正在加载个人资料…')).toBeVisible();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't04-profile-loading-1440.png');
  await expect.poll(loadHold.held).toBe(true);
  loadHold.release();
  await page.unroute(meRoute, loadHold.handler);
  await expect(page.getByText('正在加载个人资料…')).toHaveCount(0);

  // 无头像占位。
  await expect(
    profile.getByRole('img', { name: '尚未设置头像', exact: true }),
  ).toBeVisible();
  const nameInput = profile.getByLabel('昵称', { exact: true });
  const originalName = await nameInput.inputValue();
  console.log(`[profile] displayName=${originalName}`);
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't04-profile-no-avatar-1440.png');

  // 昵称校验错：只填空格，过得了浏览器 required，被 updateMeRequestSchema 的 trim 拦下。
  const nameError = profile.locator('#profile-name-error');
  await nameInput.fill('   ');
  await profile.getByRole('button', { name: '保存昵称' }).click();
  await expect(nameError).toHaveText('昵称请输入 1～30 字。');
  await expect(nameInput).toHaveAttribute('aria-invalid', 'true');
  await expect(nameInput).toHaveCSS('border-top-color', 'rgb(255, 77, 79)');
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't04-profile-name-error-1440.png');

  // 两个错误区独立：昵称错还在时选一张 GIF，头像错出现在头像区，昵称错不动。
  const avatarError = profile.locator('#profile-avatar-error');
  const avatarInput = profile.getByLabel('选择头像');
  await avatarInput.setInputFiles({
    name: 'avatar.gif',
    mimeType: 'image/gif',
    buffer: Buffer.from('GIF89a'),
  });
  await expect(avatarError).toHaveText('头像仅支持 JPEG 或 PNG 图片。');
  await expect(nameError).toHaveText('昵称请输入 1～30 字。');
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't04-profile-avatar-type-error-1440.png');

  // 头像超大：2 MB + 1 字节，页面在上传前拦下。
  await nameInput.fill(originalName);
  await expect(nameError).toHaveText('');
  await avatarInput.setInputFiles({
    name: 'avatar.png',
    mimeType: 'image/png',
    buffer: Buffer.alloc(2 * 1024 * 1024 + 1),
  });
  await expect(avatarError).toHaveText('头像不能超过 2 MB。');
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't04-profile-avatar-size-error-1440.png');

  // 昵称保存中与成功：挂起 PATCH /me，名字不变。
  const saveHold = holdMethod('PATCH');
  await page.route(meRoute, saveHold.handler);
  await profile.getByRole('button', { name: '保存昵称' }).click();
  await expect(
    profile.getByRole('button', { name: '正在保存…' }),
  ).toHaveAttribute('aria-busy', 'true');
  await expect(nameInput).toBeDisabled();
  await expect(profile.getByRole('button', { name: '改头像' })).toBeDisabled();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't04-profile-name-saving-1440.png');
  await expect.poll(saveHold.held).toBe(true);
  saveHold.release();
  await page.unroute(meRoute, saveHold.handler);
  await expect(profile.getByRole('status')).toHaveText('昵称已保存。');
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't04-profile-name-saved-1440.png');

  // 头像上传中与成功：挂起 POST /me/avatar，传一张画布生成的 PNG。
  const uploadHold = holdMethod('POST');
  await page.route(meAvatarRoute, uploadHold.handler);
  await avatarInput.setInputFiles({
    name: 'avatar.png',
    mimeType: 'image/png',
    buffer: await avatarImage(page),
  });
  await expect(
    profile.getByRole('button', { name: '正在上传…' }),
  ).toHaveAttribute('aria-busy', 'true');
  await expect(
    profile.getByRole('button', { name: '保存昵称' }),
  ).toBeDisabled();
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't04-profile-avatar-uploading-1440.png');
  await expect.poll(uploadHold.held).toBe(true);
  uploadHold.release();
  await page.unroute(meAvatarRoute, uploadHold.handler);
  await expect(profile.getByRole('status')).toHaveText('头像已更新。');
  const avatar = profile.getByRole('img', { name: '当前头像', exact: true });
  await expect
    .poll(() =>
      avatar.evaluate((node) => (node as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't04-profile-avatar-updated-1440.png');

  // 四档典型一天：有头像、管理员昵称表单、只读资料，无反馈条。
  await reopenProfile(page);
  await expect(page.getByText('正在加载个人资料…')).toHaveCount(0);
  await expect(avatar).toBeVisible();
  await fw061FourWidths(page, 't04-profile', async (width) => {
    const layout = await profile.evaluate((section) => {
      const save = section.querySelector('form button[type="submit"]')!;
      const input = section.querySelector('form .fw-input')!;
      const card = section.querySelector('.fw-profile-card')!;
      const saveRect = save.getBoundingClientRect();
      const inputRect = input.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      return {
        cardWidth: Math.round(cardRect.width),
        sameRow: Math.abs(saveRect.bottom - inputRect.bottom) <= 1,
        inCard: saveRect.right <= cardRect.right + 0.5,
      };
    });
    console.log(`[profile ${width}] ${JSON.stringify(layout)}`);
    expect(layout.inCard).toBe(true);
  });

  // 未分配门店：店长资料才显示门店行；改写 GET /me 为未分配门店的店长。
  const unassigned = async (route: Route) => {
    if (route.request().method() !== 'GET') return route.continue();
    const response = await route.fetch();
    const body = (await response.json()) as Record<string, unknown>;
    await route.fulfill({
      response,
      json: { ...body, role: 'store_manager', site: null },
    });
  };
  await page.route(meRoute, unassigned);
  await reopenProfile(page);
  await expect(page.getByText('正在加载个人资料…')).toHaveCount(0);
  await expect(profile.getByText('未分配门店', { exact: true })).toBeVisible();
  await expect(profile.getByRole('textbox')).toHaveCount(0);
  await expect(profile.getByRole('button', { name: '保存昵称' })).toHaveCount(
    0,
  );
  await page.mouse.move(5, 890);
  await fw061Shot(page, 't04-profile-unassigned-1440.png');
  await page.unroute(meRoute, unassigned);
});
