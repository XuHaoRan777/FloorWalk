import { expect, test, type Page } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { json, photo, setDemoRole, type DemoRole } from './demo-screenshot-data';
import { openDemo, runDemoDay, runHistory } from './demo-day-script';

// FW-056 T01 取证：当前任务（拍照提交）典型一天与打回重拍两态 × 390/360，与 Figma 帧并排，
// 并在 390×844、360×844 各跑一次 visual-check「三 实现页」。数据用 FW-052 --data demo 管线。
const widths = [390, 360] as const;
const output = path.resolve(
  process.env.FW_CAPTURE_ROLLOUT_OUT ?? 'docs/work/FW-056-mobile-rollout-inspection/evidence',
);
const frameDir = path.resolve('.visual/step4/source');
const SAFE_AREA = 48;

type Frame = {
  id: string;
  node: string;
  role: DemoRole;
  task: 'typical' | 'rework';
  // 典型一天照 697:2：第 3 项「门封」拍 1 张并自评合格，提交按钮可用。
  draft?: { position: number; photo: string };
};
const frames: Frame[] = [
  { id: 'typical', node: '697-2', role: 'QH-001', task: 'typical', draft: { position: 3, photo: 'cooler-2.jpg' } },
  { id: 'rework', node: '708-1450', role: 'QH-002', task: 'rework' },
];

async function settle(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(Array.from(document.images, (image) => image.decode().catch(() => undefined)));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}

async function visualCheckScript() {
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
  return checkScript;
}

async function contentHeight(page: Page) {
  return page.evaluate(() => {
    const screen = document.querySelector('[data-testid="task-detail-screen"]');
    const scrollers = Array.from(screen?.querySelectorAll<HTMLElement>('*') ?? []).filter(
      (el) => el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY),
    );
    return Math.max(...scrollers.map((el) => el.scrollHeight), window.innerHeight);
  });
}

test('当前任务两态双视口并排与 visual-check', async ({ page, browser }) => {
  test.skip(process.env.FW_CAPTURE_ROLLOUT !== '1', '仅在 FW-056 拍照页取证模式运行。');
  test.setTimeout(20 * 60_000);
  await mkdir(output, { recursive: true });

  const main = await openDemo(browser);
  const built = await runDemoDay(main.demo, main.clock, main.managers, '2026-11-24');
  await page.clock.setFixedTime(new Date('2026-11-24T15:20:00+08:00'));

  const checkScript = await visualCheckScript();

  const composite = await browser.newPage();
  const reports: unknown[] = [];
  const shots: unknown[] = [];
  try {
    for (const frame of frames) {
      await setDemoRole(page, frame.role);
      const taskId = frame.task === 'typical' ? built.ids.todayTaskId : built.variants.rework;
      for (const width of widths) {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(`/inspection/${taskId}`);
        const screen = page.getByTestId('task-detail-screen');
        await expect(screen.getByTestId('task-item-1')).toBeVisible({ timeout: 60_000 });
        await expect(page.getByText('正在更新任务详情…', { exact: true })).toHaveCount(0, { timeout: 30_000 });
        if (frame.draft) {
          const item = screen.getByTestId(`task-item-${frame.draft.position}`);
          const shot = await photo(frame.draft.photo);
          const chooser = page.waitForEvent('filechooser');
          await item.getByTestId(`capture-item-${frame.draft.position}`).click();
          await (await chooser).setFiles({ name: shot.name, mimeType: shot.mimeType, buffer: shot.buffer });
          await item.getByTestId(`assess-pass-${frame.draft.position}`).click();
          await expect(item.getByTestId(`submit-item-${frame.draft.position}`)).toBeEnabled();
          // 鼠标点击会把键盘焦点留在选项上，截图前移走，只拍选中态（T04 盲评核实焦点环）。
          await item.getByTestId(`assess-pass-${frame.draft.position}`).blur();
        }
        await settle(page);
        reports.push({ id: frame.id, width, result: await page.evaluate(checkScript) });
        const height = await contentHeight(page);
        await page.setViewportSize({ width, height });
        await settle(page);
        const implPath = path.join(output, `capture-${frame.id}-${width}.png`);
        await page.screenshot({ path: implPath });
        const frameBuf = await readFile(path.join(frameDir, `${frame.node}.png`));
        const implBuf = await readFile(implPath);
        await composite.setViewportSize({ width: 390 + width + 16, height: 800 });
        await composite.setContent(
          '<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;display:flex;gap:16px;align-items:flex-start;font:13px sans-serif}header{height:24px;background:#eee;padding:3px 8px}img{display:block}</style>' +
            `<section><header>Figma ${frame.node.replace('-', ':')}（裁顶 ${SAFE_AREA}px）</header><div style="overflow:hidden"><img src="data:image/png;base64,${frameBuf.toString('base64')}" style="margin-top:-${SAFE_AREA}px"></div></section>` +
            `<section><header>实现 · ${frame.id} · ${width}</header><img src="data:image/png;base64,${implBuf.toString('base64')}"></section>`,
        );
        await composite.screenshot({ path: path.join(output, `compare-capture-${frame.id}-${width}.png`), fullPage: true });
        shots.push({ id: frame.id, width, url: page.url(), height });
      }
    }
  } finally {
    await composite.close();
  }
  await writeFile(path.join(output, 'visual-check-capture.json'), JSON.stringify({ reports, shots }, null, 2));
  console.log('visual-check-capture', JSON.stringify(reports));
});

// FW-056 T02 取证：巡检记录典型一天（首屏 10 条＋加载更多）与「加载后无更多」两态 × 390/360，
// 与 Figma 记录帧 661:3544 / 661:3752 并排（帧从本机 .visual/step4/records-sheet.png 裁出，存本单元 evidence/figma/）。
// 数据：FW-052 runHistory 补 11-22、11-23 两天 plain 历史，再跑 11-24 演示日；店长 QH-001，15:20。
const recordFrames = [
  { id: 'typical', node: '661-3544' },
  { id: 'no-more', node: '661-3752' },
] as const;

async function scrollHeight(page: Page) {
  return page.evaluate(() => {
    const scrollers = Array.from(document.querySelectorAll<HTMLElement>('*')).filter(
      (el) => el.scrollHeight > el.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY),
    );
    const tabBar = document.querySelector('[role="tablist"]')?.getBoundingClientRect().height ?? 0;
    return Math.max(...scrollers.map((el) => el.scrollHeight + tabBar + el.getBoundingClientRect().top), window.innerHeight);
  });
}

test('巡检记录两态双视口并排与 visual-check', async ({ page, browser }) => {
  test.skip(process.env.FW_CAPTURE_ROLLOUT !== '1', '仅在 FW-056 取证模式运行。');
  test.setTimeout(40 * 60_000);
  await mkdir(output, { recursive: true });

  const main = await openDemo(browser);
  await runHistory(main.demo, main.clock, main.managers, ['2026-11-22', '2026-11-23'], 'plain');
  await runDemoDay(main.demo, main.clock, main.managers, '2026-11-24');
  // 不钉浏览器时钟：FlatList 分批渲染依赖时间差，Date.now 固定后追加页不渲染；品牌行日期取 today 接口的任务日期。
  const checkScript = await visualCheckScript();

  const composite = await browser.newPage();
  const reports: unknown[] = [];
  const shots: unknown[] = [];
  try {
    await setDemoRole(page, 'QH-001');
    for (const frame of recordFrames) {
      for (const width of widths) {
        await page.setViewportSize({ width, height: 844 });
        await page.goto('/records');
        const rows = page.locator('[data-testid^="record-row-"]');
        // Metro 忙时 1.7 MB 文楷字体可能超过 expo-font 的 12 s 加载时限并弹错误层；重载一次。
        await expect(rows.first()).toBeVisible({ timeout: 30_000 }).catch(async () => {
          await page.reload();
          await expect(rows.first()).toBeVisible({ timeout: 60_000 });
        });
        if (frame.id === 'no-more') {
          while (await page.getByTestId('load-more-records').count()) {
            const loaded = await rows.count();
            const more = page.waitForResponse(
              (r) => r.url().includes('/api/inspector/inspections') && new URL(r.url()).searchParams.has('cursor'),
            );
            await page.getByTestId('load-more-records').click();
            expect((await more).status()).toBe(200);
            await expect(rows).not.toHaveCount(loaded, { timeout: 15_000 });
            await rows.last().scrollIntoViewIfNeeded();
          }
          await expect(page.getByText('没有更多了', { exact: true })).toBeVisible();
        } else {
          await expect(page.getByTestId('load-more-records')).toBeAttached();
        }
        await settle(page);
        // Tabs 把已访问的「今日待巡」场景留在 DOM 里，叠在记录页下方（被记录页白底盖住，截图不可见），
        // visual-check 只按 visibility/display/opacity 过滤，会把它和记录页文字算成重叠。取证前把不含记录行、
        // 也不是底栏的兄弟场景设成 visibility:hidden，并把被藏节点的原样式写进报告。
        const hiddenScenes = await page.evaluate(() => {
          const row = document.querySelector('[data-testid^="record-row-"]');
          const out: string[] = [];
          for (let node = row; node && node !== document.body; node = node.parentElement) {
            for (const sib of Array.from(node.parentElement?.children ?? [])) {
              if (sib === node || !(sib instanceof HTMLElement)) continue;
              if (sib.querySelector('[role="tablist"]') || sib.getAttribute('role') === 'tablist') continue;
              if (!(sib.textContent ?? '').includes('今日待巡') || !sib.querySelector('[data-testid="mobile-brand-row"]')) continue;
              const st = getComputedStyle(sib);
              out.push(`${sib.tagName} display=${st.display} visibility=${st.visibility} opacity=${st.opacity} zIndex=${st.zIndex} aria-hidden=${sib.getAttribute('aria-hidden')}`);
              sib.style.visibility = 'hidden';
            }
          }
          return out;
        });
        reports.push({ id: `records-${frame.id}`, width, rows: await rows.count(), hiddenScenes, result: await page.evaluate(checkScript) });
        const height = await scrollHeight(page);
        await page.setViewportSize({ width, height });
        await settle(page);
        const implPath = path.join(output, `records-${frame.id}-${width}.png`);
        await page.screenshot({ path: implPath });
        const frameBuf = await readFile(path.join(output, 'figma', `records-${frame.node}.png`));
        const implBuf = await readFile(implPath);
        await composite.setViewportSize({ width: 390 + width + 16, height: 800 });
        await composite.setContent(
          '<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;display:flex;gap:16px;align-items:flex-start;font:13px sans-serif}header{height:24px;background:#eee;padding:3px 8px}img{display:block}</style>' +
            `<section><header>Figma ${frame.node.replace('-', ':')}（裁顶 ${SAFE_AREA}px）</header><div style="overflow:hidden"><img src="data:image/png;base64,${frameBuf.toString('base64')}" style="margin-top:-${SAFE_AREA}px"></div></section>` +
            `<section><header>实现 · records-${frame.id} · ${width}</header><img src="data:image/png;base64,${implBuf.toString('base64')}"></section>`,
        );
        await composite.screenshot({ path: path.join(output, `compare-records-${frame.id}-${width}.png`), fullPage: true });
        shots.push({ id: frame.id, width, url: page.url(), height });
      }
    }
  } finally {
    await composite.close();
  }
  await writeFile(path.join(output, 'visual-check-records.json'), JSON.stringify({ reports, shots }, null, 2));
  console.log('visual-check-records', JSON.stringify(reports));
});

// FW-056 T03 取证：记录详情典型一天（QH-001 上午货架巡检，全部通过带照片，帧 440:810「现场照片可查看」）
// 与本页特有状态「不合格判定」（QH-002 午间运营巡检，管理员判第 1、2 项不合格，帧 432:134「多项与沟通入口」）× 390/360。
// 帧取本机 .visual/step4/record-07.png、record-00.png（record-NN＝拼图第 NN+1 帧），复制到本单元 evidence/figma/。
// 从记录列表点卡片进入，任务名经路由参数带入（裁决 #4）；分数徽标（行内）在本页截图（AC-04）。
const detailFrames = [
  { id: 'typical', node: '440-810', role: 'QH-001' as const },
  { id: 'failed', node: '432-134', role: 'QH-002' as const },
];

test('记录详情两态双视口并排与 visual-check', async ({ page, browser }) => {
  test.skip(process.env.FW_CAPTURE_ROLLOUT !== '1', '仅在 FW-056 取证模式运行。');
  test.setTimeout(30 * 60_000);
  await mkdir(output, { recursive: true });

  const main = await openDemo(browser);
  const built = await runDemoDay(main.demo, main.clock, main.managers, '2026-11-24');
  const failedInspection = (
    await json<{ inspectionId: string | null }>(
      main.managers['QH-002'].request,
      `/inspector/tasks/${built.ids.reviewTaskId}`,
    )
  ).inspectionId!;
  const targets = { typical: built.ids.managerRecordId, failed: failedInspection };
  const checkScript = await visualCheckScript();

  const composite = await browser.newPage();
  const reports: unknown[] = [];
  const shots: unknown[] = [];
  try {
    for (const frame of detailFrames) {
      await setDemoRole(page, frame.role);
      const target = targets[frame.id as keyof typeof targets];
      for (const width of widths) {
        await page.setViewportSize({ width, height: 844 });
        await page.goto('/records');
        const rows = page.locator('[data-testid^="record-row-"]');
        await expect(rows.first()).toBeVisible({ timeout: 30_000 }).catch(async () => {
          await page.reload();
          await expect(rows.first()).toBeVisible({ timeout: 60_000 });
        });
        const row = page.getByTestId(`record-row-${target}`);
        while (!(await row.count())) {
          const loaded = await rows.count();
          await page.getByTestId('load-more-records').click();
          await expect(rows).not.toHaveCount(loaded, { timeout: 15_000 });
        }
        await row.scrollIntoViewIfNeeded();
        await row.click();
        await expect(page.getByTestId('record-detail-summary')).toBeVisible({ timeout: 30_000 });
        await expect(page.getByTestId('record-chat-entry')).toContainText(/巡检沟通/);
        await expect(page.locator('[data-testid^="record-photo-"]').first()).toBeVisible({ timeout: 30_000 });
        await expect(page.getByText('正在加载照片…', { exact: true })).toHaveCount(0, { timeout: 30_000 });
        await settle(page);
        // Stack 推入后记录列表场景仍留在 DOM 下层；与 T02 同法，把含记录卡、不含详情摘要的兄弟场景设 visibility:hidden 并记入报告。
        const hiddenScenes = await page.evaluate(() => {
          const summary = document.querySelector('[data-testid="record-detail-summary"]');
          const out: string[] = [];
          for (let node = summary; node && node !== document.body; node = node.parentElement) {
            for (const sib of Array.from(node.parentElement?.children ?? [])) {
              if (sib === node || !(sib instanceof HTMLElement)) continue;
              if (!sib.querySelector('[data-testid^="record-row-"]')) continue;
              const st = getComputedStyle(sib);
              out.push(`${sib.tagName} display=${st.display} visibility=${st.visibility} zIndex=${st.zIndex} aria-hidden=${sib.getAttribute('aria-hidden')}`);
              sib.style.visibility = 'hidden';
            }
          }
          return out;
        });
        reports.push({ id: `record-detail-${frame.id}`, width, url: page.url(), hiddenScenes, result: await page.evaluate(checkScript) });
        const height = await scrollHeight(page);
        await page.setViewportSize({ width, height });
        await settle(page);
        const implPath = path.join(output, `record-detail-${frame.id}-${width}.png`);
        await page.screenshot({ path: implPath });
        const frameBuf = await readFile(path.join(output, 'figma', `record-detail-${frame.node}.png`));
        const implBuf = await readFile(implPath);
        await composite.setViewportSize({ width: 390 + width + 16, height: 800 });
        await composite.setContent(
          '<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;display:flex;gap:16px;align-items:flex-start;font:13px sans-serif}header{height:24px;background:#eee;padding:3px 8px}img{display:block}</style>' +
            `<section><header>Figma ${frame.node.replace('-', ':')}</header><img src="data:image/png;base64,${frameBuf.toString('base64')}"></section>` +
            `<section><header>实现 · record-detail-${frame.id} · ${width}</header><img src="data:image/png;base64,${implBuf.toString('base64')}"></section>`,
        );
        await composite.screenshot({ path: path.join(output, `compare-record-detail-${frame.id}-${width}.png`), fullPage: true });
        shots.push({ id: frame.id, width, url: page.url(), height });
      }
    }
  } finally {
    await composite.close();
  }
  await writeFile(path.join(output, 'visual-check-record-detail.json'), JSON.stringify({ reports, shots }, null, 2));
  console.log('visual-check-record-detail', JSON.stringify(reports));
});

// FW-057 T01 取证：巡检沟通典型一天（QH-001 下午冷柜巡检三条消息，陈晓宁 14:42/14:47、许嘉诚 15:20，帧 432:681「多条消息」）
// 与本页特有状态「发送失败保留草稿」（同会话，发送请求断网，帧 432:861）× 390/360。帧取本机 .visual/step4/chat-02.png、chat-08.png
// （chat-NN＝拼图第 NN+1 帧）。从拍照页「巡检沟通」入口行进入（FW-056 起拍照页不再内嵌聊天）。
const chatFrames = [
  { id: 'typical', node: '432-681', sheet: 'chat-02.png' },
  { id: 'send-failed', node: '432-861', sheet: 'chat-08.png' },
] as const;

test('巡检沟通两态双视口并排与 visual-check', async ({ page, browser }) => {
  test.skip(process.env.FW_CAPTURE_ROLLOUT !== '1', '仅在取证模式运行。');
  test.setTimeout(20 * 60_000);
  await mkdir(output, { recursive: true });

  const main = await openDemo(browser);
  const built = await runDemoDay(main.demo, main.clock, main.managers, '2026-11-24');
  const inspectionId = built.ids.chatInspectionId;
  const checkScript = await visualCheckScript();
  const messagesUrl = (url: URL) => url.pathname.endsWith(`/inspections/${inspectionId}/messages`);

  const composite = await browser.newPage();
  const reports: unknown[] = [];
  const shots: unknown[] = [];
  try {
    await setDemoRole(page, 'QH-001');
    for (const frame of chatFrames) {
      for (const width of widths) {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(`/inspection/${built.ids.todayTaskId}`);
        const entry = page.getByTestId('task-chat-entry');
        await expect(entry).toContainText('巡检沟通 · 3 条', { timeout: 60_000 });
        await entry.click();
        await expect(page).toHaveURL(`/chat/${inspectionId}`);
        const list = page.getByTestId('chat-message-list');
        await expect(list.getByText('收到，请补一张清理后的门封照片。')).toBeVisible({ timeout: 30_000 });
        if (frame.id === 'send-failed') {
          await page.route(messagesUrl, async (route) => {
            if (route.request().method() === 'POST') await route.abort('internetdisconnected');
            else await route.continue();
          });
          const input = page.getByRole('textbox', { name: '聊天内容' });
          await input.fill('我已重新检查冷柜温度，请帮忙复核。');
          await page.getByRole('button', { name: '发送', exact: true }).click();
          await expect(page.getByText('网络连接失败，请检查网络后重试。', { exact: true })).toBeVisible();
          await expect(input).toHaveValue('我已重新检查冷柜温度，请帮忙复核。');
          await input.blur();
          await page.unroute(messagesUrl);
        }
        await settle(page);
        // Stack 推入后拍照页场景仍留在 DOM 下层；同 FW-056 记录详情，把不含消息列表的兄弟场景设 visibility:hidden 并记入报告。
        const hiddenScenes = await page.evaluate(() => {
          const list = document.querySelector('[data-testid="chat-message-list"]');
          const out: string[] = [];
          for (let node = list; node && node !== document.body; node = node.parentElement) {
            for (const sib of Array.from(node.parentElement?.children ?? [])) {
              if (sib === node || !(sib instanceof HTMLElement)) continue;
              if (!sib.querySelector('[data-testid="task-detail-screen"]')) continue;
              const st = getComputedStyle(sib);
              out.push(`${sib.tagName} display=${st.display} visibility=${st.visibility} zIndex=${st.zIndex} aria-hidden=${sib.getAttribute('aria-hidden')}`);
              sib.style.visibility = 'hidden';
            }
          }
          return out;
        });
        reports.push({ id: `chat-${frame.id}`, width, url: page.url(), hiddenScenes, result: await page.evaluate(checkScript) });
        const implPath = path.join(output, `chat-${frame.id}-${width}.png`);
        await page.screenshot({ path: implPath });
        const frameBuf = await readFile(path.resolve('.visual/step4', frame.sheet));
        const implBuf = await readFile(implPath);
        await composite.setViewportSize({ width: 390 + width + 16, height: 800 });
        await composite.setContent(
          '<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;display:flex;gap:16px;align-items:flex-start;font:13px sans-serif}header{height:24px;background:#eee;padding:3px 8px}img{display:block}</style>' +
            `<section><header>Figma ${frame.node.replace('-', ':')}</header><img src="data:image/png;base64,${frameBuf.toString('base64')}"></section>` +
            `<section><header>实现 · chat-${frame.id} · ${width}</header><img src="data:image/png;base64,${implBuf.toString('base64')}"></section>`,
        );
        await composite.screenshot({ path: path.join(output, `compare-chat-${frame.id}-${width}.png`), fullPage: true });
        shots.push({ id: frame.id, width, url: page.url() });
      }
    }
  } finally {
    await composite.close();
  }
  await writeFile(path.join(output, 'visual-check-chat.json'), JSON.stringify({ reports, shots }, null, 2));
  console.log('visual-check-chat', JSON.stringify(reports));
});

// FW-057 T02 取证：店长「通知」Tab 典型一天（QH-001 陈晓宁 15:20，未读 2 条＋已读，帧 661:4622「多条」）
// 与本页特有状态「全部已读后」（同账号点「全部已读」，按钮置灰、只剩已读组，帧 663:4706）× 390/360。
// 帧从本机 .visual/step4/manager-notif-sheet.png 第 1、7 帧裁出，存本单元 evidence/figma/。
const notificationFrames = [
  { id: 'typical', node: '661-4622' },
  { id: 'all-read', node: '663-4706' },
] as const;

test('通知两态双视口并排与 visual-check', async ({ page, browser }) => {
  test.skip(process.env.FW_CAPTURE_ROLLOUT !== '1', '仅在取证模式运行。');
  test.setTimeout(20 * 60_000);
  await mkdir(output, { recursive: true });

  const main = await openDemo(browser);
  await runDemoDay(main.demo, main.clock, main.managers, '2026-11-24');
  const checkScript = await visualCheckScript();

  const composite = await browser.newPage();
  const reports: unknown[] = [];
  const shots: unknown[] = [];
  try {
    await setDemoRole(page, 'QH-001');
    for (const frame of notificationFrames) {
      for (const width of widths) {
        await page.setViewportSize({ width, height: 844 });
        await page.goto('/notifications');
        const inbox = page.getByTestId('notification-inbox');
        const firstRow = inbox.locator('[data-testid^="notification-"]').filter({ hasText: '2026' }).first();
        await expect(firstRow).toBeVisible({ timeout: 30_000 }).catch(async () => {
          await page.reload();
          await expect(firstRow).toBeVisible({ timeout: 60_000 });
        });
        const markAll = page.getByRole('button', { name: '全部已读', exact: true });
        if (frame.id === 'all-read' && (await page.getByTestId('notification-section-unread').count())) {
          const done = page.waitForResponse((r) => r.url().endsWith('/me/notifications/read-all'));
          await markAll.click();
          expect((await done).status()).toBe(204);
        }
        if (frame.id === 'all-read') {
          await expect(page.getByTestId('notification-section-unread')).toHaveCount(0);
          await expect(markAll).toBeDisabled();
        } else {
          await expect(page.getByTestId('notification-section-unread')).toBeVisible();
        }
        await settle(page);
        // Tabs 把已访问的其他 Tab 场景留在 DOM 下层；同记录页，把不含通知收件箱、带品牌行的兄弟场景设 visibility:hidden 并记入报告。
        const hiddenScenes = await page.evaluate(() => {
          const list = document.querySelector('[data-testid="notification-inbox"]');
          const out: string[] = [];
          for (let node = list; node && node !== document.body; node = node.parentElement) {
            for (const sib of Array.from(node.parentElement?.children ?? [])) {
              if (sib === node || !(sib instanceof HTMLElement)) continue;
              if (sib.querySelector('[role="tablist"]') || sib.getAttribute('role') === 'tablist') continue;
              if (!sib.querySelector('[data-testid="mobile-brand-row"]')) continue;
              // 本页页头（品牌行＋「通知」标题行）也是列表的兄弟节点，靠「全部已读」区分，不藏。
              if ((sib.textContent ?? '').includes('全部已读')) continue;
              const st = getComputedStyle(sib);
              out.push(`${sib.tagName} display=${st.display} visibility=${st.visibility} zIndex=${st.zIndex} aria-hidden=${sib.getAttribute('aria-hidden')}`);
              sib.style.visibility = 'hidden';
            }
          }
          return out;
        });
        reports.push({ id: `notifications-${frame.id}`, width, hiddenScenes, result: await page.evaluate(checkScript) });
        const implPath = path.join(output, `notifications-${frame.id}-${width}.png`);
        await page.screenshot({ path: implPath });
        const frameBuf = await readFile(path.join(output, 'figma', `notifications-${frame.node}.png`));
        const implBuf = await readFile(implPath);
        await composite.setViewportSize({ width: 390 + width + 16, height: 800 });
        await composite.setContent(
          '<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;display:flex;gap:16px;align-items:flex-start;font:13px sans-serif}header{height:24px;background:#eee;padding:3px 8px}img{display:block}</style>' +
            `<section><header>Figma ${frame.node.replace('-', ':')}（裁顶 ${SAFE_AREA}px）</header><div style="overflow:hidden"><img src="data:image/png;base64,${frameBuf.toString('base64')}" style="margin-top:-${SAFE_AREA}px"></div></section>` +
            `<section><header>实现 · notifications-${frame.id} · ${width}</header><img src="data:image/png;base64,${implBuf.toString('base64')}"></section>`,
        );
        await composite.screenshot({ path: path.join(output, `compare-notifications-${frame.id}-${width}.png`), fullPage: true });
        shots.push({ id: frame.id, width, url: page.url() });
      }
    }
  } finally {
    await composite.close();
  }
  await writeFile(path.join(output, 'visual-check-notifications.json'), JSON.stringify({ reports, shots }, null, 2));
  console.log('visual-check-notifications', JSON.stringify(reports));
});

// FW-057 T03 取证：「我的」店长 /profile 与管理员 /admin/profile × 390/360，与 Figma 帧并排。
// 店长：头像空（帧 763:747，上传前）、典型（740:532，上传演示头像后）；
// 管理员：典型（740:659）、编辑昵称中（765:2252）。浏览器时钟固定在演示日 15:20（本月统计按浏览器日期取月）。
// 确认弹窗：两页代码里没有确认（退出登录直接退出，step4 第六批「按代码画」），
// 改在用到它的日程方案页取「删除方案」原位确认（帧 709:3768），只展开不点确认，不写库。
// 帧图从本机 .visual/step4/source 拷到本单元 evidence/figma/。
const profileFrames = [
  { id: 'manager-empty', node: '763-747', role: 'QH-001', path: '/profile' },
  { id: 'manager-typical', node: '740-532', role: 'QH-001', path: '/profile' },
  { id: 'admin-typical', node: '740-659', role: 'admin', path: '/admin/profile' },
  { id: 'admin-editing', node: '765-2252', role: 'admin', path: '/admin/profile' },
] as const;

async function uploadDemoAvatar(page: Page) {
  const buffer = await readFile(path.resolve('.visual/step3/assets/avatar-sample.png'));
  const apiBase = `http://127.0.0.1:${3100 + Number(process.env.FW_SLOT) * 10}/api`;
  const response = await page.request.post(`${apiBase}/me/avatar`, {
    multipart: { file: { name: 'avatar.png', mimeType: 'image/png', buffer } },
  });
  expect(response.status()).toBe(201);
}

// Tabs 把访问过的其他 Tab 场景留在 DOM 下层；同记录页、通知页，把不含本页标记、带品牌行的兄弟场景设 hidden 并记入报告。
async function hideOtherScenes(page: Page, testId: string) {
  return page.evaluate((marker) => {
    // 从本页屏幕根（最近的同时含标记与品牌行的祖先）往上走，本页页头不藏。
    let root = document.querySelector(`[data-testid="${marker}"]`);
    while (root && !root.querySelector('[data-testid="mobile-brand-row"]')) root = root.parentElement;
    const out: string[] = [];
    for (let node = root; node && node !== document.body; node = node.parentElement) {
      for (const sib of Array.from(node.parentElement?.children ?? [])) {
        if (sib === node || !(sib instanceof HTMLElement)) continue;
        if (sib.querySelector('[role="tablist"]') || sib.getAttribute('role') === 'tablist') continue;
        if (!sib.querySelector('[data-testid="mobile-brand-row"]')) continue;
        const st = getComputedStyle(sib);
        out.push(`${sib.tagName} display=${st.display} visibility=${st.visibility} aria-hidden=${sib.getAttribute('aria-hidden')}`);
        sib.style.visibility = 'hidden';
      }
    }
    return out;
  }, testId);
}
async function composeWithFrame(
  composite: Page,
  implPath: string,
  framePath: string,
  title: string,
  width: number,
  outPath: string,
) {
  const frameBuf = await readFile(framePath);
  const implBuf = await readFile(implPath);
  await composite.setViewportSize({ width: 390 + width + 16, height: 800 });
  await composite.setContent(
    '<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;display:flex;gap:16px;align-items:flex-start;font:13px sans-serif}header{height:24px;background:#eee;padding:3px 8px}img{display:block}</style>' +
      `<section><header>${title}（裁顶 ${SAFE_AREA}px）</header><div style="overflow:hidden"><img src="data:image/png;base64,${frameBuf.toString('base64')}" style="margin-top:-${SAFE_AREA}px"></div></section>` +
      `<section><header>实现 · ${path.basename(implPath, '.png')}</header><img src="data:image/png;base64,${implBuf.toString('base64')}"></section>`,
  );
  await composite.screenshot({ path: outPath, fullPage: true });
}

test('我的两页与原位确认双视口并排与 visual-check', async ({ page, browser }) => {
  test.skip(process.env.FW_CAPTURE_ROLLOUT !== '1', '仅在取证模式运行。');
  test.setTimeout(20 * 60_000);
  await mkdir(output, { recursive: true });

  const main = await openDemo(browser);
  await runDemoDay(main.demo, main.clock, main.managers, '2026-11-24');
  await page.clock.setFixedTime(new Date('2026-11-24T15:20:00+08:00'));
  const checkScript = await visualCheckScript();
  const figmaDir = path.join(output, 'figma');

  const composite = await browser.newPage();
  const reports: unknown[] = [];
  const shots: unknown[] = [];
  let role: DemoRole | null = null;
  try {
    for (const frame of profileFrames) {
      if (role !== frame.role) {
        await setDemoRole(page, frame.role);
        role = frame.role;
      }
      if (frame.id === 'manager-typical' || frame.id === 'admin-typical') await uploadDemoAvatar(page);
      for (const width of widths) {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(frame.path);
        await expect(page.getByRole('heading', { name: '我的', exact: true })).toBeVisible({ timeout: 60_000 });
        if (frame.id === 'manager-empty') {
          await expect(page.getByLabel('尚未设置头像', { exact: true })).toBeVisible({ timeout: 30_000 });
        } else {
          await expect(page.getByTestId('profile-avatar')).toBeVisible({ timeout: 30_000 });
        }
        if (frame.role === 'QH-001') {
          await expect(page.getByLabel('所属门店', { exact: true })).toHaveText('梧桐路店');
          // 本月统计取完前显示「—」；数字以脚本实际数据为准，不追帧里的 166/165/159。
          await expect(page.getByText('—', { exact: true })).toHaveCount(0, { timeout: 60_000 });
        }
        if (frame.id === 'admin-editing') {
          await page.getByTestId('profile-edit').click();
          await expect(page.getByLabel('昵称', { exact: true })).toHaveValue('许嘉诚');
        }
        await settle(page);
        const hiddenScenes = await hideOtherScenes(page, 'profile-change-avatar');
        reports.push({ id: `profile-${frame.id}`, width, hiddenScenes, result: await page.evaluate(checkScript) });
        const implPath = path.join(output, `profile-${frame.id}-${width}.png`);
        await page.setViewportSize({ width, height: await scrollHeight(page) });
        await settle(page);
        await page.screenshot({ path: implPath });
        await composeWithFrame(
          composite,
          implPath,
          path.join(figmaDir, `profile-${frame.node}.png`),
          `Figma ${frame.node.replace('-', ':')}`,
          width,
          path.join(output, `compare-profile-${frame.id}-${width}.png`),
        );
        shots.push({ id: frame.id, width, url: page.url() });
      }
    }
    // 原位确认：管理员日程方案页「早班延长巡检」展开删除确认，只展开不确认。
    for (const width of widths) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/admin/schedules');
      const card = page.locator('[data-testid^="schedule-"]').filter({ hasText: '早班延长巡检' });
      await expect(card).toBeVisible({ timeout: 60_000 });
      await card.getByRole('button', { name: '删除方案', exact: true }).click();
      await expect(card.getByRole('button', { name: '确认删除方案', exact: true })).toBeVisible();
      await settle(page);
      reports.push({ id: 'confirm-schedule-delete', width, result: await page.evaluate(checkScript) });
      const implPath = path.join(output, `confirm-schedule-delete-${width}.png`);
      await page.screenshot({ path: implPath });
      await composeWithFrame(
        composite,
        implPath,
        path.join(figmaDir, 'confirm-709-3768.png'),
        'Figma 709:3768',
        width,
        path.join(output, `compare-confirm-schedule-delete-${width}.png`),
      );
      shots.push({ id: 'confirm-schedule-delete', width, url: page.url() });
    }
  } finally {
    await composite.close();
  }
  await writeFile(path.join(output, 'visual-check-profile.json'), JSON.stringify({ reports, shots }, null, 2));
  console.log('visual-check-profile', JSON.stringify(reports));
});
