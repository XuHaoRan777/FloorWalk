import { mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { apiBase } from './admin-fixtures';
import {
  createDashboardFixture,
  dashboardPassword,
} from './dashboard-fixtures';

const viewport = { width: 390, height: 844 };

test('按路由清单截图店长端和管理员端页面', async ({ page }) => {
  test.setTimeout(240_000);
  test.skip(
    !process.env.FW_SCREENSHOT_ROUTES || !process.env.FW_SCREENSHOT_OUTPUT,
    '仅由 scripts/dev/mobile-screenshots.mjs 调用。',
  );
  const notificationIds = [randomUUID(), randomUUID()];
  const output = path.resolve(process.env.FW_SCREENSHOT_OUTPUT ?? '');
  const routes = (process.env.FW_SCREENSHOT_ROUTES ?? '')
    .split(',')
    .filter(Boolean)
    .map((entry) => {
      const separator = entry.indexOf(':');
      const role = entry.slice(0, separator);
      const route = entry.slice(separator + 1);
      if (!['manager', 'admin'].includes(role) || !route.startsWith('/')) {
        throw new Error(`无效路由：${entry}`);
      }
      return { role, route };
    });

  if (routes.length === 0 || !output)
    throw new Error('截图路由清单和输出目录不能为空。');

  const fixture = await createDashboardFixture(page, apiBase);
  try {
    const tasks = [
      await fixture.addTask({ ai: true, results: ['pending'], job: 'manual' }),
      await fixture.addTask({ results: ['pending'] }),
    ];
    await fixture.pool.query(
      'UPDATE floorwalk.users SET must_change_password = false WHERE id = $1',
      [fixture.managerId],
    );
    await fixture.pool.query(
      `UPDATE floorwalk.users SET display_name = '陈晓宁',
       login_name = 'chen.xiaoning@example.test'
       WHERE id = $1`,
      [fixture.managerId],
    );
    await fixture.pool.query(
      `UPDATE floorwalk.users SET display_name = '周谨言',
       login_name = 'zhou.jinyan@example.test'
       WHERE org_id = $1 AND role = 'admin'`,
      [fixture.orgId],
    );
    fixture.managerLogin = 'chen.xiaoning@example.test';
    fixture.email = 'zhou.jinyan@example.test';
    await fixture.pool.query(
      `UPDATE floorwalk.organizations SET name = '禾木餐饮' WHERE id = $1`,
      [fixture.orgId],
    );
    await fixture.pool.query(
      `UPDATE floorwalk.sites SET
         name = CASE WHEN code = 'STAT-1' THEN '梧桐路店' ELSE '湖滨路店' END,
         code = CASE WHEN code = 'STAT-1' THEN 'WT-01' ELSE 'HB-02' END
       WHERE id = ANY($1::uuid[])`,
      [fixture.siteIds],
    );
    await fixture.pool.query(
      `UPDATE floorwalk.templates SET name = CASE
         WHEN name = '人工模板' THEN '早市开档检查'
         ELSE '冷柜温度与食材陈列' END
       WHERE org_id = $1`,
      [fixture.orgId],
    );
    await fixture.pool.query(
      `UPDATE floorwalk.inspections SET status = 'passed', score = 94,
       submitted_at = now(), decided_at = now()
       WHERE id = $1`,
      [tasks[1].inspectionId],
    );
    await fixture.pool.query(
      `UPDATE floorwalk.inspection_tasks SET template_id = $2, status = 'submitted'
       WHERE id = $1`,
      [tasks[1].taskId, fixture.templateIds[0]],
    );
    const admin = await fixture.pool.query<{ id: string }>(
      'SELECT id FROM floorwalk.users WHERE login_name = $1',
      [fixture.email],
    );
    await fixture.pool.query(
      `INSERT INTO floorwalk.notifications
         (id, org_id, user_id, type, payload_json)
       VALUES ($1, $2, $3, 'task_overdue', $5::jsonb),
              ($4, $2, $6, 'manual_review_needed', $7::jsonb)`,
      [
        notificationIds[0],
        fixture.orgId,
        fixture.managerId,
        notificationIds[1],
        JSON.stringify({ taskId: tasks[1].taskId }),
        admin.rows[0]?.id,
        JSON.stringify({
          taskId: tasks[0].taskId,
          inspectionId: tasks[0].inspectionId,
          position: 1,
        }),
      ],
    );
    await mkdir(output, { recursive: true });
    await page.setViewportSize(viewport);
    let activeRole = '';

    for (const { role, route: requestedRoute } of routes) {
      if (activeRole !== role) {
        await page.request.delete(`${apiBase}/auth/session`).catch(() => undefined);
        await page.goto('/');
        const loginName = role === 'admin' ? fixture.email : fixture.managerLogin;
        await expect(page.getByLabel('登录名', { exact: true })).toBeVisible({
          timeout: 45_000,
        });
        await page.getByLabel('登录名', { exact: true }).fill(loginName);
        await page.getByLabel('密码', { exact: true }).fill(dashboardPassword);
        const loginResponse = page.waitForResponse(
          (response) =>
            response.url().endsWith('/api/auth/session') &&
            response.request().method() === 'POST',
        );
        await page.getByTestId('login-button').click();
        expect((await loginResponse).status()).toBe(201);
        activeRole = role;
      }

      const route = requestedRoute
        .replaceAll('{taskId}', tasks[0].taskId)
        .replaceAll('{inspectionId}', tasks[0].inspectionId)
        .replaceAll('{templateName}', encodeURIComponent('冷柜温度与食材陈列'));
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1000);
      await expect(
        page.getByRole('heading', { name: '登录', exact: true }),
      ).toHaveCount(0);
      const fileName = `${role}-${requestedRoute.split('?')[0]
        .replace(/^\//, '')
        .replace(/\{[^}]+\}/g, 'detail')
        .replaceAll('/', '-') || 'home'}.png`;
      await page.screenshot({ path: path.join(output, fileName) });
      await expect(page.locator('body')).toBeVisible();
    }
  } finally {
    await fixture.pool.query(
      'DELETE FROM floorwalk.notifications WHERE id = ANY($1::uuid[])',
      [notificationIds],
    );
    await fixture.cleanup();
  }
});
