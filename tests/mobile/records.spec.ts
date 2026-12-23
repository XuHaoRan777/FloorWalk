import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { createPool } from '../../apps/api/src/db/client.js';

const email = 'inspector@northbean.example';
const password = 'northbean-demo';
const apiBase = `http://127.0.0.1:${3100 + Number(process.env.FW_SLOT) * 10}/api`;
const createdInspectionIds: string[] = [];
const createdTaskIds: string[] = [];
let colleagueId: string | undefined;
let colleagueInspectionId: string | undefined;

type RecordItem = {
  id: string;
  taskDate: string | null;
  templateName: string;
  name: string;
  taskStatus: 'not_started' | 'in_progress' | 'submitted' | 'overdue' | null;
  status: 'draft' | 'submitted' | 'in_review' | 'rework' | 'failed' | 'passed';
  score: number | null;
  createdAt: string;
  submittedAt: string | null;
};

const statusLabels: Record<RecordItem['status'], string> = {
  draft: '草稿',
  submitted: '待审核',
  in_review: '审核中',
  rework: '待补交',
  failed: '未通过',
  passed: '已通过',
};

const taskStatusLabels: Record<
  Exclude<RecordItem['taskStatus'], null>,
  string
> = {
  not_started: '未开始',
  in_progress: '进行中',
  submitted: '已提交',
  overdue: '逾期',
};

const formatDate = (value: string | null) =>
  value
    ? new Date(value).toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

function slotDatabaseUrl() {
  const databaseUrl = new URL(process.env.DATABASE_URL ?? '');
  databaseUrl.pathname = `/floorwalk_e2e_${process.env.FW_SLOT}`;
  return databaseUrl.toString();
}

async function login(page: Page) {
  await page.goto('/');
  await page.getByLabel('登录名').fill(email);
  await page.getByLabel('密码').fill(password);
  await page.getByTestId('login-button').click();
  await page.getByRole('button', { name: 'Northbean', exact: true }).click();
  await expect(
    page.getByRole('tab', { name: '记录', exact: true }),
  ).toBeVisible();
}

async function readAllRecords(page: Page) {
  const items: RecordItem[] = [];
  let cursor: string | null = null;
  do {
    const query = new URLSearchParams({ limit: '10' });
    if (cursor) query.set('cursor', cursor);
    const response = await page
      .context()
      .request.get(`${apiBase}/inspector/inspections?${query.toString()}`);
    expect(response.status()).toBe(200);
    const pageBody = (await response.json()) as {
      items: RecordItem[];
      nextCursor: string | null;
    };
    items.push(...pageBody.items);
    cursor = pageBody.nextCursor;
  } while (cursor);
  return items;
}

async function createTestRecords(page: Page) {
  const todayResponse = await page
    .context()
    .request.get(`${apiBase}/inspector/today`);
  expect(todayResponse.status()).toBe(200);
  const today = (await todayResponse.json()) as {
    site: { id: string };
    templates: Array<{
      id: string;
      items: Array<{
        position: number;
        title: string;
        minPhotoCount: number;
        acceptanceCriteria: string;
        critical: boolean;
      }>;
    }>;
  };
  const template = today.templates[0];
  const templateId = template?.id;
  expect(templateId).toBeTruthy();
  expect(template?.items.length).toBeGreaterThan(0);

  const pool = createPool(slotDatabaseUrl());
  try {
    const store = await pool.query<{ id: string; orgId: string }>(
      `SELECT id, org_id AS "orgId" FROM floorwalk.sites WHERE id = $1`,
      [today.site.id],
    );
    const currentUser = await pool.query<{ id: string }>(
      'SELECT id FROM floorwalk.users WHERE login_name = $1',
      [email],
    );
    const site = store.rows[0];
    const inspectorId = currentUser.rows[0]?.id;
    if (!site || !inspectorId || !template)
      throw new Error('记录夹具缺少店长、门店或模板。');
    const now = new Date();
    const startsAt = new Date(now.getTime() - 60 * 60 * 1000);
    const dueAt = new Date(now.getTime() + 60 * 60 * 1000);
    const createInspection = async (ownerId: string, occurrence: number) => {
      const task = await pool.query<{ id: string }>(
        `INSERT INTO floorwalk.inspection_tasks
           (org_id, site_id, template_id, task_date, position, occurrence,
            starts_at, due_at, status, name)
         VALUES ($1, $2, $3, CURRENT_DATE, $4, $4, $5, $6, 'submitted',
           (SELECT name FROM floorwalk.templates WHERE id = $3))
         RETURNING id`,
        [site.orgId, today.site.id, templateId, occurrence, startsAt, dueAt],
      );
      const taskId = task.rows[0].id;
      createdTaskIds.push(taskId);
      const inspection = await pool.query<{ id: string }>(
        `INSERT INTO floorwalk.inspections
           (task_id, site_id, template_id, inspector_id, status, score,
            submitted_at, decided_at)
         VALUES ($1, $2, $3, $4, 'passed', 100, $5, $5) RETURNING id`,
        [taskId, today.site.id, templateId, ownerId, now],
      );
      const inspectionId = inspection.rows[0].id;
      createdInspectionIds.push(inspectionId);
      await pool.query(
        `INSERT INTO floorwalk.inspection_items
           (inspection_id, position, title, min_photo_count, acceptance_criteria,
            critical, result, self_assessment, first_self_assessment, first_result,
            uploaded_by_id, uploaded_at, note)
         SELECT $1, position, title, min_photo_count, acceptance_criteria,
            critical, 'pass', 'pass', 'pass', 'pass', $2, $3,
            CASE WHEN position = 1 THEN '同店店员填写的记录备注' ELSE NULL END
         FROM floorwalk.template_items WHERE template_id = $4`,
        [inspectionId, ownerId, now, templateId],
      );
      return inspectionId;
    };

    for (let index = 0; index < 19; index += 1)
      await createInspection(inspectorId, index);

    const colleague = await pool.query<{ id: string }>(
      `INSERT INTO floorwalk.users (login_name, password_hash, display_name, role, site_id, org_id)
       SELECT $1, 'test-hash', '同店测试店长', 'store_manager', id, org_id
       FROM floorwalk.sites WHERE id = $2
       RETURNING id`,
      [`records-${randomUUID()}@northbean.example`, today.site.id],
    );
    colleagueId = colleague.rows[0].id;
    colleagueInspectionId = await createInspection(colleagueId, 19);
  } finally {
    await pool.end();
  }
}

test.afterEach(async () => {
  const pool = createPool(slotDatabaseUrl());
  try {
    const inspectionIds = [
      ...createdInspectionIds,
      ...(colleagueInspectionId ? [colleagueInspectionId] : []),
    ];
    if (inspectionIds.length) {
      await pool.query(
        `DELETE FROM floorwalk.inspection_item_decisions
         WHERE inspection_item_id IN
           (SELECT id FROM floorwalk.inspection_items WHERE inspection_id = ANY($1::uuid[]))`,
        [inspectionIds],
      );
      await pool.query(
        `DELETE FROM floorwalk.evidence
         WHERE inspection_item_id IN
           (SELECT id FROM floorwalk.inspection_items WHERE inspection_id = ANY($1::uuid[]))`,
        [inspectionIds],
      );
      await pool.query(
        'DELETE FROM floorwalk.inspection_participants WHERE inspection_id = ANY($1::uuid[])',
        [inspectionIds],
      );
      await pool.query(
        'DELETE FROM floorwalk.reviews WHERE inspection_id = ANY($1::uuid[])',
        [inspectionIds],
      );
      await pool.query(
        'DELETE FROM floorwalk.inspection_items WHERE inspection_id = ANY($1::uuid[])',
        [inspectionIds],
      );
      await pool.query(
        'DELETE FROM floorwalk.inspections WHERE id = ANY($1::uuid[])',
        [inspectionIds],
      );
    }
    if (createdTaskIds.length)
      await pool.query(
        'DELETE FROM floorwalk.inspection_tasks WHERE id = ANY($1::uuid[])',
        [createdTaskIds],
      );
    if (colleagueId)
      await pool.query('DELETE FROM floorwalk.users WHERE id = $1', [
        colleagueId,
      ]);
  } finally {
    await pool.end();
    createdInspectionIds.length = 0;
    createdTaskIds.length = 0;
    colleagueId = undefined;
    colleagueInspectionId = undefined;
  }
});

test('记录列表按 API 分页显示，支持加载更多和刷新回到第一页', async ({
  page,
}) => {
  await login(page);
  await createTestRecords(page);
  const expectedRecords = await readAllRecords(page);
  expect(expectedRecords.length).toBeGreaterThanOrEqual(20);
  expect(
    expectedRecords.some((record) => record.id === colleagueInspectionId),
  ).toBe(true);

  await page.getByRole('tab', { name: '记录', exact: true }).click();
  const rows = page.locator('[data-testid^="record-row-"]');
  await expect(rows).toHaveCount(10);
  const firstPageIds = expectedRecords.slice(0, 10).map((record) => record.id);
  expect(
    await rows.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('data-testid')?.slice(11)),
    ),
  ).toEqual(firstPageIds);

  const firstRecord = expectedRecords[0];
  const firstRow = page.getByTestId(`record-row-${firstRecord.id}`);
  await expect(
    firstRow.getByText(
      firstRecord.taskStatus
        ? `任务状态：${taskStatusLabels[firstRecord.taskStatus]}`
        : `巡检状态：${statusLabels[firstRecord.status]}`,
    ),
  ).toBeVisible();
  // FW-056 T02：记录卡照 FW-053 裁决表 #4 以任务名为主标题、模板名为副行（同名时只显示一次）；仍断言模板名在卡内可见。
  await expect(firstRow.getByText(firstRecord.name, { exact: true }))
    .toBeVisible();
  await expect(firstRow.getByText(firstRecord.templateName, { exact: true }))
    .toBeVisible();
  if (firstRecord.taskDate) {
    const [, month, day] = firstRecord.taskDate.split('-');
    await expect(
      firstRow.getByText(`${month}月${day}日`, { exact: true }),
    ).toBeVisible();
  }
  await expect(
    firstRow.getByText(
      `分数：${firstRecord.score === null ? '—' : `${firstRecord.score} 分`}`,
    ),
  ).toBeVisible();
  await expect(
    firstRow.getByText(`创建时间：${formatDate(firstRecord.createdAt)}`),
  ).toBeVisible();
  await expect(
    firstRow.getByText(`提交时间：${formatDate(firstRecord.submittedAt)}`),
  ).toBeVisible();

  await page.getByTestId('load-more-records').click();
  await expect(rows).toHaveCount(Math.min(expectedRecords.length, 20));
  await page.getByTestId('load-more-records').click();
  await expect(rows).toHaveCount(expectedRecords.length);
  expect(
    await rows.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('data-testid')?.slice(11)),
    ),
  ).toEqual(expectedRecords.map((record) => record.id));
  await expect(page.getByText('没有更多了')).toBeVisible();

  await page.reload();
  await expect(rows).toHaveCount(10);
  expect(
    await rows.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('data-testid')?.slice(11)),
    ),
  ).toEqual(firstPageIds);
});

test('刷新时丢弃仍在途的旧游标页', async ({ page }) => {
  await login(page);
  await createTestRecords(page);
  const expectedRecords = await readAllRecords(page);
  const expectedFirstPage = expectedRecords
    .slice(0, 10)
    .map((record) => record.id);

  await page.getByRole('tab', { name: '记录', exact: true }).click();
  const rows = page.locator('[data-testid^="record-row-"]');
  await expect(rows).toHaveCount(10);

  let releaseCursorResponse: (() => void) | undefined;
  const cursorResponseGate = new Promise<void>((resolve) => {
    releaseCursorResponse = resolve;
  });
  let cursorRequestArrived: (() => void) | undefined;
  const cursorRequest = new Promise<void>((resolve) => {
    cursorRequestArrived = resolve;
  });
  await page.route('**/api/inspector/inspections*', async (route) => {
    if (!new URL(route.request().url()).searchParams.has('cursor'))
      return route.continue();
    cursorRequestArrived?.();
    await cursorResponseGate;
    await route.continue();
  });

  await page.getByTestId('load-more-records').click();
  await cursorRequest;
  const reload = page.reload();
  releaseCursorResponse?.();
  await reload;

  await expect(rows).toHaveCount(10);
  expect(
    await rows.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('data-testid')?.slice(11)),
    ),
  ).toEqual(expectedFirstPage);
  await page.getByTestId('load-more-records').click();
  await expect(rows).toHaveCount(20);
  expect(
    await rows.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('data-testid')?.slice(11)),
    ),
  ).toEqual(expectedRecords.slice(0, 20).map((record) => record.id));
});

test('记录详情只读显示检查项、照片和按时间排列的审核历史', async ({ page }) => {
  await login(page);
  await createTestRecords(page);
  const meResponse = await page.context().request.get(`${apiBase}/me`);
  expect(meResponse.status()).toBe(200);
  const me = await meResponse.json();
  const colleagueResponse = await page
    .context()
    .request.get(`${apiBase}/inspections/${colleagueInspectionId}`);
  expect(colleagueResponse.status()).toBe(200);
  const colleague = await colleagueResponse.json();
  expect(colleague.inspectorId).toBe(colleagueId);
  expect(colleague.inspectorId).not.toBe(me.id);
  await page.getByRole('tab', { name: '记录', exact: true }).click();
  await page.getByTestId(`record-row-${colleague.id}`).click();
  await expect(page.getByTestId('record-detail-summary')).toContainText(
    '状态：已通过',
  );
  await expect(page.getByTestId('record-item-1')).toContainText(
    '同店店员填写的记录备注',
  );
  await expect(
    page.getByTestId('record-item-1').getByText('合格', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: '返回记录', exact: true }).click();

  const records = await readAllRecords(page);
  let expected: {
    id: string;
    status: RecordItem['status'];
    score: number | null;
    items: Array<{
      position: number;
      title: string;
      result: string;
      note: string | null;
      evidence: Array<{ id: string }>;
    }>;
    reviews: Array<{ id: string; action: string; comment: string | null }>;
  } | null = null;

  for (const record of records) {
    const response = await page
      .context()
      .request.get(`${apiBase}/inspections/${record.id}`);
    if (!response.ok()) continue;
    const detail = (await response.json()) as NonNullable<typeof expected>;
    if (detail.items.some((item) => item.evidence.length)) {
      expected = detail;
      break;
    }
  }
  expect(expected).not.toBeNull();
  if (!expected) throw new Error('种子记录缺少照片。');

  await page.getByRole('tab', { name: '记录', exact: true }).click();
  const recordRows = page.locator('[data-testid^="record-row-"]');
  while (!(await page.getByTestId(`record-row-${expected.id}`).count())) {
    const loaded = await recordRows.count();
    await page.getByTestId('load-more-records').click();
    await expect(recordRows).not.toHaveCount(loaded);
  }
  await page.getByTestId(`record-row-${expected.id}`).click();
  await expect(page.getByTestId('record-detail-summary')).toContainText(
    statusLabels[expected.status],
  );
  await expect(page.getByTestId('record-detail-summary')).toContainText(
    expected.score === null ? '分数：—' : `分数：${expected.score} 分`,
  );

  for (const item of expected.items) {
    const row = page.getByTestId(`record-item-${item.position}`);
    await expect(row).toContainText(item.title);
    await expect(
      row.getByText(
        item.result === 'pass'
          ? '合格'
          : item.result === 'rework'
            ? '打回'
            : item.result === 'fail'
              ? '不合格'
              : '未检查',
        { exact: true },
      ),
    ).toBeVisible();
    await expect(row).toContainText(`备注：${item.note || '—'}`);
    for (const evidence of item.evidence)
      await expect(
        page.getByTestId(`record-photo-${evidence.id}`),
      ).toBeVisible();
  }

  for (const item of expected.items) {
    for (const evidence of item.evidence) {
      const photo = page.getByTestId(`record-photo-${evidence.id}`);
      await expect
        .poll(async () =>
          photo
            .locator('img')
            .evaluateAll((images) =>
              images.some((image) => image.complete && image.naturalWidth > 0),
            ),
        )
        .toBe(true);
    }
  }

  await expect(page.getByText('暂无审核记录。')).toBeVisible();
  await expect(page.locator('[data-testid^="review-"]')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: /合格|不合格|提交巡检/ }),
  ).toHaveCount(0);
  // FW-056 T03：照 FW-053 裁决 #1，记录详情底部内嵌聊天换为「巡检沟通」入口行，先点入口进聊天页再断言标题、输入框与发送。
  await page.getByTestId('record-chat-entry').click();
  await expect(page).toHaveURL(`/chat/${expected.id}`);
  await expect(page.getByText('巡检聊天')).toBeVisible();
  await expect(page.getByLabel('聊天内容')).toBeVisible();
  await expect(page.getByRole('button', { name: '发送' })).toBeVisible();
});

test('记录列表区分首次加载和空列表', async ({ page }) => {
  await login(page);
  let releaseResponse: (() => void) | undefined;
  const responseGate = new Promise<void>((resolve) => {
    releaseResponse = resolve;
  });
  await page.route('**/api/inspector/inspections*', async (route) => {
    await responseGate;
    await route.continue();
  });
  const initialResponse = page.waitForResponse((response) =>
    response.url().includes('/api/inspector/inspections'),
  );
  await page.getByRole('tab', { name: '记录', exact: true }).click();
  await expect(page.getByText('正在加载巡检记录…')).toBeVisible();
  releaseResponse?.();
  await initialResponse;
  const expectedRecords = await readAllRecords(page);
  await expect(page.locator('[data-testid^="record-row-"]')).toHaveCount(
    expectedRecords.length,
  );

  await page.unroute('**/api/inspector/inspections*');
  await page.route('**/api/inspector/inspections*', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ items: [], nextCursor: null }),
    }),
  );
  await page.reload();
  await expect(page.getByText('暂无巡检记录。')).toBeVisible();
});

test('网络错误、接口错误显示中文提示，401 返回登录页', async ({ page }) => {
  await login(page);
  const initialResponse = page.waitForResponse((response) =>
    new URL(response.url()).searchParams.get('limit') === '10' &&
      response.url().includes('/api/inspector/inspections'),
  );
  await page.getByRole('tab', { name: '记录', exact: true }).click();
  await expect(page).toHaveURL(/\/records(?:\?.*)?$/);
  await initialResponse;

  const outcomes: Array<
    | { type: 'network'; message: string }
    | { type: 'http'; status: number; code: string; message: string }
  > = [
    { type: 'network', message: '网络连接失败，请检查网络后重试。' },
    {
      type: 'http',
      status: 400,
      code: 'VALIDATION_FAILED',
      message: '提交内容有误，请检查后重试。',
    },
    {
      type: 'http',
      status: 403,
      code: 'FORBIDDEN',
      message: '当前账号没有权限执行此操作。',
    },
    {
      type: 'http',
      status: 404,
      code: 'NOT_FOUND',
      message: '请求的数据不存在。',
    },
    {
      type: 'http',
      status: 401,
      code: 'UNAUTHENTICATED',
      message: '登录已失效，请重新登录。',
    },
  ];
  let current = 0;
  await page.route('**/api/inspector/inspections*', async (route) => {
    if (new URL(route.request().url()).searchParams.get('limit') !== '10') {
      return route.continue();
    }
    const outcome = outcomes[current];
    if (!outcome) return route.continue();
    current += 1;
    if (outcome.type === 'network') return route.abort();
    await route.fulfill({
      status: outcome.status,
      contentType: 'application/json',
      body: JSON.stringify({ code: outcome.code, message: 'API error' }),
    });
  });

  for (const outcome of outcomes.slice(0, -1)) {
    await page.reload();
    await expect(page.getByText(outcome.message)).toBeVisible();
  }

  await page.reload();
  await expect(page.getByRole('heading', { name: '登录' })).toBeVisible();
});
