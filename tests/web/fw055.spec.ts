import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import type { AdminTodayResponse, TaskReview } from '@libs/shared';

const evidenceDir = path.resolve('docs/work/FW-055-web-review-slice/evidence');
const imageUrl =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/S1sAAAAASUVORK5CYII=';
const timestamp = new Date(Date.now() + 30 * 60_000).toISOString();
const taskDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}).format(new Date(timestamp));
const uploaderId = '10000000-0000-4000-8000-000000000001';

function makeTask(id: string, siteId: string, siteCode: string, siteName: string) {
  const inspectionId = `${id.slice(0, 8)}-0000-4000-8000-000000000001`;
  const itemId = `${id.slice(0, 8)}-0000-4000-8000-000000000002`;
  return {
    id,
    siteId,
    templateId: '20000000-0000-4000-8000-000000000001',
    taskDate,
    position: 1,
    startsAt: new Date(Date.parse(timestamp) - 60 * 60_000).toISOString(),
    dueAt: new Date(Date.parse(timestamp) + 60 * 60_000).toISOString(),
    status: 'submitted',
    createdAt: timestamp,
    inspectionId,
    inspectionStatus: 'draft',
    score: null,
    submittedAt: timestamp,
    decidedAt: null,
    site: { id: siteId, code: siteCode, name: siteName, active: true, createdAt: timestamp },
    templateName: '货架与冷柜巡查',
    name: '下午冷柜巡检',
    items: [
      {
        id: itemId,
        inspectionId,
        position: 1,
        title: '冷柜陈列',
        minPhotoCount: 2,
        acceptanceCriteria: '拍清冷柜陈列，确认商品摆放整齐。',
        critical: true,
        result: 'pending',
        note: null,
        createdAt: timestamp,
        selfAssessment: 'pass',
        firstSelfAssessment: 'pass',
        firstResult: null,
        uploadedById: uploaderId,
        uploadedByName: siteCode === 'QH-001' ? '陈晓宁' : '周雨晴',
        uploadedAt: timestamp,
        incomplete: false,
        manuallyDecidedAfterCompletion: false,
        aiReviewStatus: 'manual',
        aiReason: 'AI 置信不足，转人工。',
        lastReworkReason: null,
        evidence: [1, 2].map((position) => ({
          id: `${id.slice(0, 8)}-0000-4000-8000-00000000000${position + 2}`,
          inspectionItemId: itemId,
          storageKey: `org/${siteId}/evidence/${position}.jpg`,
          mime: 'image/jpeg',
          size: 1,
          createdAt: timestamp,
        })),
      },
    ],
  } satisfies TaskReview;
}

test('FW-055 T01 首次进入队列默认选中首个待人工任务', async ({ page }) => {
  const first = makeTask(
    '30000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    'QH-001',
    '梧桐路店',
  );
  const next = makeTask(
    '30000000-0000-4000-8000-000000000002',
    '40000000-0000-4000-8000-000000000002',
    'QH-002',
    '桂花巷店',
  );
  let queue: TaskReview[] = [first, next];
  await page.route('**/api/review/tasks', async (route) =>
    route.fulfill({ json: queue }),
  );
  await page.route('**/api/inspections/*/messages**', async (route) =>
    route.fulfill({ json: { messages: [], hasMoreBefore: false } }),
  );
  await page.route('**/api/dashboard/today', async (route) => {
    const today: AdminTodayResponse = {
      date: taskDate,
      timezone: 'Asia/Shanghai',
      summary: { expected: 1, completed: 0, overdue: 0 },
      tasks: [
        {
          id: first.id,
          siteId: first.siteId,
          templateId: first.templateId,
          taskDate,
          position: first.position,
          startsAt: first.startsAt,
          dueAt: first.dueAt,
          status: 'submitted',
          createdAt: timestamp,
          site: first.site,
          templateName: first.templateName,
          name: first.name,
          score: null,
          criticalFailure: false,
        },
      ],
    };
    await route.fulfill({ json: today });
  });
  await page.route('**/api/evidence/*', async (route) =>
    route.fulfill({ json: { url: imageUrl, expiresAt: timestamp } }),
  );
  await page.route(
    '**/api/tasks/*/items/*/decision',
    async (route) => {
      const updated = {
        ...first,
        decidedAt: timestamp,
        inspectionStatus: 'rework',
        items: [
          {
            ...first.items[0],
            result: 'rework',
            lastReworkReason: '门封照片反光，请补拍。',
          },
        ],
      } satisfies TaskReview;
      queue = [updated, next];
      await route.fulfill({ json: updated });
    },
  );

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/login');
  await page.getByLabel('登录名').fill('hq@northbean.example');
  await page.getByLabel('密码').fill('northbean-demo');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await expect(page.getByRole('heading', { name: '总部看板' })).toBeVisible();
  await page
    .getByLabel('控制台导航')
    .getByRole('button', { name: '审核队列', exact: true })
    .click();

  const workspace = page.locator('.fw-review-workspace');
  await expect(workspace).toBeVisible();
  await expect(workspace.getByRole('heading', { name: '梧桐路店' })).toBeVisible();
  await expect(
    workspace.getByRole('heading', { name: '梧桐路店' }),
  ).toHaveText('下午冷柜巡检');
  await expect(workspace.getByRole('heading', { name: '检查项' })).toBeVisible();
  const panelGroup = workspace.getByRole('group', { name: '审核详情内容' });
  const itemsTab = panelGroup.getByRole('button', { name: '检查项' });
  const chatTab = panelGroup.getByRole('button', { name: /巡检沟通/ });
  await expect(itemsTab).toHaveAttribute('aria-pressed', 'true');
  await expect(chatTab).toHaveAttribute('aria-pressed', 'false');
  await expect(workspace.getByRole('textbox', { name: '聊天内容' })).toBeHidden();
  const layout = await workspace.evaluate((element) => {
    const queuePane = element.querySelector('.fw-review-queue')!;
    const detailPane = element.querySelector('.fw-review-detail')!;
    const itemsPane = element.querySelector('.fw-review-items-scroll')!;
    const heading = queuePane.querySelector('.fw-review-queue__heading')!;
    return {
      queueRight: queuePane.getBoundingClientRect().right,
      detailLeft: detailPane.getBoundingClientRect().left,
      headingWidth: heading.clientWidth,
      headingScrollWidth: heading.scrollWidth,
      queueOverflow: getComputedStyle(queuePane).overflowY,
      detailOverflow: getComputedStyle(detailPane).overflowY,
      itemsOverflow: getComputedStyle(itemsPane).overflowY,
      pageOverflow:
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    };
  });
  expect(layout.queueRight).toBeLessThanOrEqual(layout.detailLeft + 1);
  expect(layout.headingScrollWidth).toBeLessThanOrEqual(layout.headingWidth);
  expect(layout.queueOverflow).toBe('auto');
  expect(layout.detailOverflow).toBe('hidden');
  expect(layout.itemsOverflow).toBe('auto');
  expect(layout.pageOverflow).toBe(0);
  await expect(
    workspace.locator('.fw-review-detail img').first(),
  ).toHaveJSProperty('naturalWidth', 1);
  await mkdir(evidenceDir, { recursive: true });
  await page.screenshot({
    path: path.join(evidenceDir, 't01-typical-day-1440.png'),
    animations: 'disabled',
  });
  await page
    .getByLabel('控制台导航')
    .getByRole('button', { name: '今日视图', exact: true })
    .click();
  await expect(page.getByRole('heading', { name: '今日视图' })).toBeVisible();
  const taskRow = page
    .getByRole('region', { name: '各店今日任务' })
    .getByRole('row')
    .filter({ hasText: first.name });
  await expect(taskRow).toBeVisible();
  await expect(taskRow).toContainText(first.templateName);
});

test('FW-055 右栏分段切换保留聊天草稿并支持左右方向键', async ({ page }) => {
  const task = makeTask(
    '30000000-0000-4000-8000-000000000011',
    '40000000-0000-4000-8000-000000000011',
    'QH-011',
    '梧桐路店',
  );
  let messageLoads = 0;
  await page.route('**/api/review/tasks', async (route) =>
    route.fulfill({ json: [task] }),
  );
  await page.route('**/api/inspections/*/messages**', async (route) => {
    if (!new URL(route.request().url()).searchParams.has('after'))
      messageLoads += 1;
    await route.fulfill({
      json: {
        messages: [],
        hasMoreBefore: false,
      },
    });
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/login');
  await page.getByLabel('登录名').fill('hq@northbean.example');
  await page.getByLabel('密码').fill('northbean-demo');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page
    .getByLabel('控制台导航')
    .getByRole('button', { name: '审核队列', exact: true })
    .click();

  const tabs = page.getByRole('group', { name: '审核详情内容' });
  const itemsTab = tabs.getByRole('button', { name: '检查项' });
  const chatTab = tabs.getByRole('button', { name: /巡检沟通/ });
  await expect(itemsTab).toHaveAttribute('aria-pressed', 'true');
  await expect(chatTab).toHaveAttribute('aria-pressed', 'false');
  await chatTab.click();
  const composer = page.getByRole('textbox', { name: '聊天内容' });
  await expect(composer).toBeVisible();
  await expect(page.getByText('暂无聊天消息')).toBeVisible();
  const messageLoadsBeforeSwitch = messageLoads;
  await composer.fill('尚未发送的草稿');
  await expect(chatTab).toHaveAttribute('aria-pressed', 'true');
  await expect(chatTab).toContainText('0');
  await itemsTab.click();
  await expect(itemsTab).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(chatTab).toBeFocused();
  await expect(chatTab).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('ArrowLeft');
  await expect(itemsTab).toBeFocused();
  await expect(itemsTab).toHaveAttribute('aria-pressed', 'true');
  await chatTab.click();
  await expect(composer).toHaveValue('尚未发送的草稿');
  expect(messageLoadsBeforeSwitch).toBeGreaterThan(0);
  expect(messageLoads).toBe(messageLoadsBeforeSwitch);

  await page.setViewportSize({ width: 420, height: 900 });
  const queueRow = page.locator('.fw-review-queue .fw-list-row').first();
  const metadata = queueRow.locator('.fw-review-task-metadata');
  await expect(metadata.locator('> span')).toHaveCount(4);
  await expect(metadata.locator('.fw-review-task-date')).toHaveText(task.taskDate);
  await expect(metadata.locator('.fw-review-task-time')).toHaveCSS(
    'white-space',
    'nowrap',
  );
  const metadataText = await metadata.evaluate((element) => ({
    display: getComputedStyle(element).display,
    lines: (element as HTMLElement).innerText.split('\n'),
  }));
  expect(metadataText.display).toBe('flex');
  expect(metadataText.lines).toHaveLength(3);
  expect((await queueRow.innerText()).match(new RegExp(task.taskDate, 'g'))).toHaveLength(1);
});

test('FW-055 T02 打回焦点、照片浮层与自动前进', async ({ page }) => {
  const first = makeTask(
    '50000000-0000-4000-8000-000000000001',
    '60000000-0000-4000-8000-000000000001',
    'QH-001',
    '梧桐路店',
  );
  const next = makeTask(
    '50000000-0000-4000-8000-000000000002',
    '60000000-0000-4000-8000-000000000002',
    'QH-002',
    '桂花巷店',
  );
  first.items.push({
    ...first.items[0],
    id: '50000000-0000-4000-8000-000000000003',
    position: 2,
    title: '门封',
    result: 'pending',
    selfAssessment: null,
    firstSelfAssessment: null,
    uploadedById: null,
    uploadedByName: null,
    uploadedAt: null,
    aiReviewStatus: null,
    aiReason: null,
    evidence: [],
  });
  let queue: TaskReview[] = [first, next];
  await page.route('**/api/review/tasks', async (route) =>
    route.fulfill({ json: queue }),
  );
  await page.route('**/api/inspections/*/messages**', async (route) =>
    route.fulfill({ json: { messages: [], hasMoreBefore: false } }),
  );
  await page.route('**/api/evidence/*', async (route) =>
    route.fulfill({ json: { url: imageUrl, expiresAt: timestamp } }),
  );
  await page.route('**/api/tasks/*/items/*/decision', async (route) => {
    const updated = {
      ...first,
      decidedAt: timestamp,
      inspectionStatus: 'rework',
      items: [
        {
          ...first.items[0],
          result: 'rework',
          lastReworkReason: '门封照片反光，请补拍。',
        },
      ],
    } satisfies TaskReview;
    queue = [updated, next];
    await route.fulfill({ json: updated });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/login');
  await page.getByLabel('登录名').fill('hq@northbean.example');
  await page.getByLabel('密码').fill('northbean-demo');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await expect(page.getByRole('heading', { name: '总部看板' })).toBeVisible();
  await page
    .getByLabel('控制台导航')
    .getByRole('button', { name: '审核队列', exact: true })
    .click();

  const workspace = page.locator('.fw-review-workspace');
  await expect(workspace.getByRole('heading', { name: '梧桐路店' })).toBeVisible();
  const missingItem = workspace
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { name: /门封/ }) });
  await expect(missingItem).toContainText('未上传，上传后可判定');
  await expect(missingItem.getByRole('button', { name: '通过' })).toBeDisabled();
  await expect(missingItem.getByRole('button', { name: '打回' })).toBeDisabled();
  await expect(missingItem.getByRole('button', { name: '不合格' })).toBeDisabled();
  const firstItem = workspace.getByRole('article').first();
  const photoTrigger = firstItem.getByRole('button', { name: '放大照片' }).first();
  await mkdir(evidenceDir, { recursive: true });
  await photoTrigger.click();
  const lightbox = page.getByRole('dialog', { name: '照片放大' });
  await expect(lightbox).toBeVisible();
  await expect(lightbox.locator('img')).toHaveJSProperty('naturalWidth', 1);
  await expect(lightbox).toContainText('第 1 / 2 张');
  await lightbox.getByRole('button', { name: '下一张' }).click();
  await expect(lightbox).toContainText('第 2 / 2 张');
  await lightbox.getByRole('button', { name: '原始尺寸' }).click();
  await expect(lightbox.getByRole('button', { name: '原始尺寸' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.locator('[data-radix-dialog-overlay]').click({ position: { x: 10, y: 10 } });
  await expect(lightbox).toHaveCount(0);
  await expect(photoTrigger).toBeFocused();

  const reworkTrigger = firstItem.getByRole('button', { name: '打回' });
  await reworkTrigger.click();
  const reworkRegion = firstItem.locator('[data-slot="inline-expand"]');
  await expect(reworkRegion).toHaveAttribute('data-open', 'true');
  const reason = reworkRegion.getByRole('textbox', { name: '打回理由' });
  await expect(reason).toBeFocused();
  await page.screenshot({
    path: path.join(evidenceDir, 't02-rework-expanded-1440.png'),
    animations: 'disabled',
  });
  await page.keyboard.press('Escape');
  await expect(reworkRegion).toHaveAttribute('data-open', 'false');
  await expect(reworkTrigger).toBeFocused();

  await reworkTrigger.click();
  const openRegion = firstItem.locator('[data-slot="inline-expand"]');
  await openRegion
    .getByRole('textbox', { name: '打回理由' })
    .fill('门封照片反光，请补拍。');
  await openRegion.getByRole('button', { name: '确认打回' }).click();
  await expect(
    page.getByText('已打回「冷柜陈列」 · 已通知店长陈晓宁', { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: '桂花巷店' })).toBeVisible();
  const selectedRow = workspace.locator('.fw-list-row[aria-current="true"]');
  await expect(selectedRow).toContainText('QH-002');
  await expect(
    workspace.locator('.fw-review-item[data-current="true"]'),
  ).toBeFocused();
  await page.screenshot({
    path: path.join(evidenceDir, 't02-auto-advance-1440.png'),
    animations: 'disabled',
  });
});

test('FW-055 自动前进后将焦点交给新的当前检查项', async ({ page }) => {
  const first = makeTask(
    '50000000-0000-4000-8000-000000000011',
    '60000000-0000-4000-8000-000000000011',
    'QH-011',
    '梧桐路店',
  );
  first.items.push({
    ...first.items[0],
    id: '50000000-0000-4000-8000-000000000012',
    position: 2,
    title: '冷柜陈列',
    result: 'pending',
    selfAssessment: null,
    firstSelfAssessment: null,
    uploadedById: '70000000-0000-4000-8000-000000000011',
    uploadedByName: '周雨晴',
    uploadedAt: timestamp,
    aiReviewStatus: 'manual',
    aiReason: 'AI 置信不足，转人工',
    evidence: [
      {
        id: '80000000-0000-4000-8000-000000000011',
        objectKey: 'demo/cold-case.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 1024,
      },
    ],
  });
  await page.route('**/api/review/tasks', async (route) =>
    route.fulfill({ json: [first] }),
  );
  await page.route('**/api/inspections/*/messages**', async (route) =>
    route.fulfill({ json: { messages: [], hasMoreBefore: false } }),
  );
  await page.route('**/api/tasks/*/items/*/decision', async (route) => {
    const updated = {
      ...first,
      items: [
        { ...first.items[0], result: 'pass' },
        first.items[1],
      ],
    } satisfies TaskReview;
    await route.fulfill({ json: updated });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/login');
  await page.getByLabel('登录名').fill('hq@northbean.example');
  await page.getByLabel('密码').fill('northbean-demo');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await page.getByLabel('控制台导航').getByRole('button', {
    name: '审核队列',
    exact: true,
  }).click();

  const currentItem = page.locator(
    '.fw-review-item[data-current="true"]',
  );
  await expect(currentItem).toContainText('冷柜陈列');
  await currentItem.getByRole('button', { name: '通过' }).click();
  const nextCurrentItem = page.locator(
    '.fw-review-item[data-current="true"]',
  );
  await expect(nextCurrentItem).toContainText('冷柜陈列');
  await expect(nextCurrentItem).toBeFocused();
  const currentItemBounds = await nextCurrentItem.evaluate((item) => {
    const list = item.closest('.fw-review-items-scroll');
    if (!list) return null;
    const itemBounds = item.getBoundingClientRect();
    const listBounds = list.getBoundingClientRect();
    return {
      itemTop: itemBounds.top,
      itemBottom: itemBounds.bottom,
      listTop: listBounds.top,
      listBottom: listBounds.bottom,
    };
  });
  expect(currentItemBounds).toBeTruthy();
  expect(currentItemBounds!.itemTop).toBeGreaterThanOrEqual(currentItemBounds!.listTop - 1);
  expect(currentItemBounds!.itemBottom).toBeLessThanOrEqual(currentItemBounds!.listBottom + 1);
});

test('FW-055 T02 看板门店行下钻并可清除筛选', async ({ page }) => {
  await page.route('**/api/review/tasks', async (route) =>
    route.fulfill({ json: [] }),
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/login');
  await page.getByLabel('登录名').fill('hq@northbean.example');
  await page.getByLabel('密码').fill('northbean-demo');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await expect(page.getByRole('heading', { name: '总部看板' })).toBeVisible();

  const siteRow = page.locator('.fw-dashboard-site-row').first();
  await expect(siteRow).toBeVisible();
  await siteRow.click();
  await expect(page.getByRole('heading', { name: '审核队列' })).toBeVisible();
  const capsule = page.locator('[data-slot="filter-capsule"]');
  await expect(capsule).toBeVisible();
  await expect(capsule).toContainText('门店');
  const selectedSite = await capsule.locator('.fw-filter-capsule__value').textContent();
  expect(selectedSite).toBeTruthy();
  await page.getByRole('button', { name: '清除筛选 门店' }).click();
  await expect(capsule).toHaveCount(0);
});

test('FW-055 T02 队列加载、空队列与读取失败状态', async ({ page }) => {
  let mode: 'loading' | 'empty' | 'data' | 'error' = 'loading';
  let finishLoading: (() => void) | undefined;
  await page.route('**/api/review/tasks', async (route) => {
    if (mode === 'loading')
      await new Promise<void>((resolve) => {
        finishLoading = resolve;
      });
    if (mode === 'error') {
      await route.fulfill({ status: 403, json: { message: '当前账号没有权限执行此操作。' } });
      return;
    }
    if (mode === 'data') {
      await route.fulfill({
        json: [
          makeTask(
            '30000000-0000-4000-8000-000000000001',
            '40000000-0000-4000-8000-000000000001',
            'QH-001',
            '梧桐路店',
          ),
        ],
      });
      return;
    }
    await route.fulfill({ json: [] });
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/login');
  await page.getByLabel('登录名').fill('hq@northbean.example');
  await page.getByLabel('密码').fill('northbean-demo');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  await expect(page.getByRole('heading', { name: '总部看板' })).toBeVisible();
  await page
    .getByLabel('控制台导航')
    .getByRole('button', { name: '审核队列', exact: true })
    .click();
  await expect(page.getByRole('status')).toContainText('正在加载审核队列…');
  const queueSegments = page.getByRole('group', { name: '审核队列分段' });
  await expect(
    queueSegments.getByRole('button', { name: /待人工/ }),
  ).toContainText('…');
  await expect(page.getByRole('button', { name: '待我处理 …' })).toBeVisible();
  await mkdir(evidenceDir, { recursive: true });
  await page.screenshot({
    path: path.join(evidenceDir, 't02-queue-loading-1440.png'),
    animations: 'disabled',
  });

  mode = 'empty';
  finishLoading?.();
  await expect(page.getByText('当前没有待人工或今日已判定任务。')).toBeVisible();
  await page.screenshot({
    path: path.join(evidenceDir, 't02-queue-empty-1440.png'),
    animations: 'disabled',
  });

  mode = 'data';
  await page.getByRole('button', { name: '刷新队列' }).click();
  const detailButton = page.getByRole('button', { name: '查看任务' });
  await expect(detailButton).toBeVisible();
  await detailButton.click();
  await expect(page.getByRole('button', { name: '通过' })).toBeEnabled();

  mode = 'error';
  await page.getByRole('button', { name: '刷新队列' }).click();
  await expect(page.getByText('当前账号没有权限执行此操作。')).toBeVisible();
  await expect(detailButton).toBeDisabled();
  await expect(page.getByRole('button', { name: '通过' })).toBeDisabled();
  await expect(
    page.getByRole('button', { name: '待我处理，数量暂不可用' }),
  ).toBeVisible();
  await expect(page.locator('.fw-console-pending-label')).toHaveText('待我处理');
  await page.screenshot({
    path: path.join(evidenceDir, 't02-queue-error-1440.png'),
    animations: 'disabled',
  });
});
