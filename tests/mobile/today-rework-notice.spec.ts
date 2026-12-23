import { expect, test } from '@playwright/test';
import { apiBase } from './admin-fixtures';

test('今日页显示有效打回提示并进入对应任务详情', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-24T15:20:00+08:00'));
  const siteId = '00000000-0000-4000-8000-000000000101';
  const templateId = '00000000-0000-4000-8000-000000000102';
  const taskId = '00000000-0000-4000-8000-000000000201';
  const taskDate = '2026-11-24';
  const startsAt = '2026-11-24T06:30:00.000Z';
  const dueAt = '2026-11-24T08:00:00.000Z';
  const itemId = '00000000-0000-4000-8000-000000000301';
  const reworkDeadline = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(Date.parse(dueAt) + 60 * 60 * 1000));
  const task = {
    id: taskId,
    siteId,
    templateId,
    taskDate,
    position: 0,
    startsAt,
    dueAt,
    status: 'in_progress',
    createdAt: '2026-11-24T00:00:00.000Z',
    templateName: '货架与冷柜巡查',
    name: '下午冷柜巡检',
  };
  await page.route('**/api/inspector/today', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        site: { id: siteId, code: 'QH-002', name: '桂花巷店', active: true, createdAt: task.createdAt },
        timezone: 'Asia/Shanghai',
        tasks: [task],
        templates: [],
        submittedToday: false,
        reworkInspections: [],
      }),
    }),
  );
  await page.route(`**/api/inspector/tasks/${taskId}`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ...task,
        timezone: 'Asia/Shanghai',
        inspectionId: null,
        inspectionStatus: null,
        items: [{
          id: itemId,
          position: 1,
          title: '门封',
          minPhotoCount: 1,
          acceptanceCriteria: '拍清门封边缘，确认密合、无破损。',
          result: 'rework',
          uploadedByName: '周雨晴',
          uploadedAt: '2026-11-24T07:20:00.000Z',
        }],
      }),
    }),
  );

  await page.goto('/');
  await page.getByLabel('登录名').fill('manager2@northbean.example');
  await page.getByLabel('密码').fill('northbean-demo');
  await page.getByTestId('login-button').click();
  await expect(page.getByRole('tab', { name: '今日待巡' })).toBeVisible();
  await page.goto('/today');

  await expect(page.getByTestId('today-rework-notice')).toContainText(
    `门封被打回，${reworkDeadline} 前重拍`,
  );
  await page.getByRole('button', { name: '去重拍', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/inspection/${taskId}$`));
  await expect(page.getByTestId('task-detail-screen')).toContainText('门封');
});
