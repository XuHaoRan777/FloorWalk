import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import type { Pool } from 'pg';
import { AppModule } from '../app.module.js';
import { createPool } from '../db/client.js';
import { runMigrations } from '../db/migrate.js';
import { seedDatabase } from '../db/seed.js';
import { HttpErrorFilter } from '../filters/http-exception.filter.js';
import {
  TASK_SCHEDULER_CLOCK,
  type TaskSchedulerClock,
} from '../services/task-scheduler.js';

const toleranceMs = 5000;

function driftMs(row: { createdAt: Date; dbNow: Date }) {
  return Math.abs(row.createdAt.getTime() - row.dbNow.getTime());
}

// AC-09: AppModule starts with no clock override, so every created_at below
// must come from the production real-time binding.
describe('FW-052 production clock binding', () => {
  let app: NestExpressApplication;
  let pool: Pool;
  let adminCookie: string;
  let managerCookie: string;
  let orgId: string;
  let siteId: string;
  let templateId: string;
  let chatInspectionId: string;
  let uploadTaskId: string | undefined;
  const createdInspectionIds: string[] = [];
  const createdMessageIds: string[] = [];
  const createdNotificationIds: string[] = [];
  const schedulerTaskIds: string[] = [];
  const aiInspectionIds: string[] = [];
  let probeSiteId: string | undefined;
  let probeScheduleId: string | undefined;
  let probeTemplateId: string | undefined;
  let probeStandardId: string | undefined;
  let aiTaskId: string | undefined;

  beforeAll(async () => {
    await runMigrations();
    await seedDatabase();
    pool = createPool();
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    app.useGlobalFilters(new HttpErrorFilter());
    await app.init();

    const login = async (loginName: string) => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/session')
        .send({ loginName, password: 'northbean-demo' })
        .expect(201);
      return (response.headers['set-cookie'] as unknown as string[])[0].split(
        ';',
      )[0];
    };
    adminCookie = await login('hq@northbean.example');
    managerCookie = await login('manager2@northbean.example');

    const scope = await pool.query<{ orgId: string; siteId: string }>(
      `SELECT org_id AS "orgId", id AS "siteId"
       FROM floorwalk.sites WHERE code = 'NB-001'`,
    );
    orgId = scope.rows[0].orgId;
    siteId = scope.rows[0].siteId;
    const template = await pool.query<{ id: string }>(
      `SELECT template.id FROM floorwalk.templates template
       JOIN floorwalk.template_items item
         ON item.template_id = template.id AND item.position = 1
       WHERE template.org_id = $1 AND template.ai_enabled = false
         AND item.min_photo_count = 0
       ORDER BY template.name LIMIT 1`,
      [orgId],
    );
    templateId = template.rows[0].id;
    const inspection = await pool.query<{ id: string }>(
      `SELECT id FROM floorwalk.inspections WHERE site_id = $1
       ORDER BY created_at DESC LIMIT 1`,
      [siteId],
    );
    chatInspectionId = inspection.rows[0].id;
  }, 60000);

  afterAll(async () => {
    try {
      if (createdNotificationIds.length)
        await pool.query(
          'DELETE FROM floorwalk.notifications WHERE id = ANY($1::uuid[])',
          [createdNotificationIds],
        );
      if (createdMessageIds.length)
        await pool.query(
          'DELETE FROM floorwalk.chat_messages WHERE id = ANY($1::uuid[])',
          [createdMessageIds],
        );
      if (createdInspectionIds.length) {
        await pool.query(
          `DELETE FROM floorwalk.evidence WHERE inspection_item_id IN
             (SELECT id FROM floorwalk.inspection_items
              WHERE inspection_id = ANY($1::uuid[]))`,
          [createdInspectionIds],
        );
        await pool.query(
          'DELETE FROM floorwalk.inspection_items WHERE inspection_id = ANY($1::uuid[])',
          [createdInspectionIds],
        );
        await pool.query(
          'DELETE FROM floorwalk.inspections WHERE id = ANY($1::uuid[])',
          [createdInspectionIds],
        );
      }
      for (const inspectionId of aiInspectionIds) {
        await pool.query(
          `DELETE FROM floorwalk.evidence WHERE inspection_item_id IN
             (SELECT id FROM floorwalk.inspection_items WHERE inspection_id = $1)`,
          [inspectionId],
        );
        await pool.query(
          'DELETE FROM floorwalk.inspection_items WHERE inspection_id = $1',
          [inspectionId],
        );
        await pool.query('DELETE FROM floorwalk.inspections WHERE id = $1', [
          inspectionId,
        ]);
      }
      const doomedTasks = [...(uploadTaskId ? [uploadTaskId] : []), ...(aiTaskId ? [aiTaskId] : []), ...schedulerTaskIds];
      if (doomedTasks.length)
        await pool.query(
          'DELETE FROM floorwalk.inspection_tasks WHERE id = ANY($1::uuid[])',
          [doomedTasks],
        );
      if (probeSiteId) {
        await pool.query('DELETE FROM floorwalk.site_schedules WHERE site_id = $1', [probeSiteId]);
        await pool.query('DELETE FROM floorwalk.sites WHERE id = $1', [probeSiteId]);
      }
      if (probeScheduleId)
        await pool.query('DELETE FROM floorwalk.schedules WHERE id = $1', [probeScheduleId]);
      if (probeTemplateId) {
        await pool.query('DELETE FROM floorwalk.template_items WHERE template_id = $1', [probeTemplateId]);
        await pool.query('DELETE FROM floorwalk.templates WHERE id = $1', [probeTemplateId]);
      }
      if (probeStandardId)
        await pool.query('DELETE FROM floorwalk.ai_review_standards WHERE id = $1', [probeStandardId]);
      await pool.query('DELETE FROM floorwalk.sessions');
    } finally {
      await pool.end();
      await app.close();
    }
  });

  it('keeps the injected clock provider on real time', () => {
    const clock = app.get<TaskSchedulerClock>(TASK_SCHEDULER_CLOCK);
    expect(Math.abs(clock.now().getTime() - Date.now())).toBeLessThanOrEqual(
      toleranceMs,
    );
  });

  it('stamps upload-created inspections, items and notifications with real time', async () => {
    const startedAt = Date.now();
    // A far-future task_date keeps the scheduler's daily reconcile away from it.
    const task = await pool.query<{ id: string }>(
      `INSERT INTO floorwalk.inspection_tasks
         (org_id, site_id, template_id, task_date, position, occurrence,
          starts_at, due_at, status, name)
       VALUES ($1, $2, $3, '2099-10-29', 900100, 900100, $4, $5, 'not_started',
         (SELECT name FROM floorwalk.templates WHERE id = $3))
       RETURNING id`,
      [
        orgId,
        siteId,
        templateId,
        new Date(startedAt - 60 * 60 * 1000),
        new Date(startedAt + 2 * 60 * 60 * 1000),
      ],
    );
    uploadTaskId = task.rows[0].id;
    await request(app.getHttpServer())
      .post(`/api/tasks/${uploadTaskId}/items/1/uploads`)
      .set('Cookie', managerCookie)
      .field('selfAssessment', 'pass')
      .field('note', 'AC-09 真实时钟取证。')
      .expect(201);

    const created = await pool.query<{ id: string }>(
      'SELECT id FROM floorwalk.inspections WHERE task_id = $1',
      [uploadTaskId],
    );
    expect(created.rows).toHaveLength(1);
    createdInspectionIds.push(...created.rows.map((row) => row.id));
    const inspectionId = created.rows[0].id;

    const inspection = await pool.query<{ createdAt: Date; dbNow: Date }>(
      `SELECT created_at AS "createdAt", now() AS "dbNow"
       FROM floorwalk.inspections WHERE id = $1`,
      [inspectionId],
    );
    expect(driftMs(inspection.rows[0])).toBeLessThanOrEqual(toleranceMs);

    const items = await pool.query<{ createdAt: Date; dbNow: Date }>(
      `SELECT created_at AS "createdAt", now() AS "dbNow"
       FROM floorwalk.inspection_items WHERE inspection_id = $1`,
      [inspectionId],
    );
    expect(items.rows.length).toBeGreaterThan(0);
    for (const row of items.rows)
      expect(driftMs(row)).toBeLessThanOrEqual(toleranceMs);

    const notifications = await pool.query<{
      id: string;
      createdAt: Date;
      dbNow: Date;
    }>(
      `SELECT id, created_at AS "createdAt", now() AS "dbNow"
       FROM floorwalk.notifications WHERE payload_json->>'taskId' = $1`,
      [uploadTaskId],
    );
    createdNotificationIds.push(...notifications.rows.map((row) => row.id));
    expect(notifications.rows.length).toBeGreaterThan(0);
    for (const row of notifications.rows)
      expect(driftMs(row)).toBeLessThanOrEqual(toleranceMs);
  });

  it('stamps chat messages and their notifications with real time', async () => {
    const sent = await request(app.getHttpServer())
      .post(`/api/inspections/${chatInspectionId}/messages`)
      .set('Cookie', adminCookie)
      .field('text', 'AC-09 真实时钟取证。')
      .expect(201);
    createdMessageIds.push(sent.body.id as string);

    const message = await pool.query<{ createdAt: Date; dbNow: Date }>(
      `SELECT created_at AS "createdAt", now() AS "dbNow"
       FROM floorwalk.chat_messages WHERE id = $1`,
      [sent.body.id],
    );
    expect(new Date(sent.body.createdAt as string).getTime()).toBe(
      message.rows[0].createdAt.getTime(),
    );
    expect(driftMs(message.rows[0])).toBeLessThanOrEqual(toleranceMs);

    const notifications = await pool.query<{
      id: string;
      createdAt: Date;
      dbNow: Date;
    }>(
      `SELECT id, created_at AS "createdAt", now() AS "dbNow"
       FROM floorwalk.notifications
       WHERE type = 'chat_message' AND payload_json->>'inspectionId' = $1`,
      [chatInspectionId],
    );
    createdNotificationIds.push(...notifications.rows.map((row) => row.id));
    expect(notifications.rows.length).toBeGreaterThan(0);
    for (const row of notifications.rows)
      expect(driftMs(row)).toBeLessThanOrEqual(toleranceMs);
  });
  it('stamps scheduler-created tasks with real time', async () => {
    const site = await request(app.getHttpServer())
      .post('/api/admin/sites')
      .set('Cookie', adminCookie)
      .send({ code: 'AC09-CLOCK', name: 'AC-09 时钟取证店' })
      .expect(201);
    probeSiteId = site.body.id as string;
    const schedule = await request(app.getHttpServer())
      .post('/api/admin/schedules')
      .set('Cookie', adminCookie)
      .send({
        name: 'AC-09 时钟取证时窗',
        days: Array.from({ length: 7 }, (_, index) => ({
          weekday: index + 1,
          enabled: true,
          tasks: [{ templateId, startsAt: '00:00', endsAt: '00:00' }],
        })),
      })
      .expect(201);
    probeScheduleId = schedule.body.id as string;
    await request(app.getHttpServer())
      .put('/api/admin/site-schedules')
      .set('Cookie', adminCookie)
      .send({ siteIds: [probeSiteId], scheduleId: probeScheduleId })
      .expect(200);

    const tasks = await pool.query<{ id: string; createdAt: Date; dbNow: Date }>(
      `SELECT id, created_at AS "createdAt", now() AS "dbNow"
       FROM floorwalk.inspection_tasks WHERE site_id = $1`,
      [probeSiteId],
    );
    expect(tasks.rows.length).toBeGreaterThan(0);
    schedulerTaskIds.push(...tasks.rows.map((row) => row.id));
    for (const row of tasks.rows)
      expect(driftMs(row)).toBeLessThanOrEqual(toleranceMs);
  });

  it('stamps ai review jobs with real time', async () => {
    const standard = await request(app.getHttpServer())
      .post('/api/admin/ai-standards')
      .set('Cookie', adminCookie)
      .send({ name: 'AC-09 时钟取证标准', prompt: 'AC-09 真实时钟取证。' })
      .expect(201);
    probeStandardId = standard.body.id as string;
    const template = await request(app.getHttpServer())
      .post('/api/admin/templates')
      .set('Cookie', adminCookie)
      .send({
        name: 'AC-09 时钟取证模板',
        aiEnabled: true,
        aiStandardId: probeStandardId,
        items: [
          {
            title: '备注项',
            minPhotoCount: 0,
            acceptanceCriteria: '',
            critical: false,
          },
        ],
      })
      .expect(201);
    probeTemplateId = template.body.id as string;
    const startedAt = Date.now();
    const task = await pool.query<{ id: string }>(
      `INSERT INTO floorwalk.inspection_tasks
         (org_id, site_id, template_id, task_date, position, occurrence,
          starts_at, due_at, status, name)
       VALUES ($1, $2, $3, '2099-10-30', 900200, 900200, $4, $5, 'not_started',
         (SELECT name FROM floorwalk.templates WHERE id = $3))
       RETURNING id`,
      [
        orgId,
        siteId,
        probeTemplateId,
        new Date(startedAt - 60 * 60 * 1000),
        new Date(startedAt + 2 * 60 * 60 * 1000),
      ],
    );
    aiTaskId = task.rows[0].id;
    await request(app.getHttpServer())
      .post(`/api/tasks/${aiTaskId}/items/1/uploads`)
      .set('Cookie', managerCookie)
      .field('selfAssessment', 'pass')
      .field('note', 'AC-09 真实时钟取证。')
      .expect(201);
    const inspection = await pool.query<{ id: string }>(
      'SELECT id FROM floorwalk.inspections WHERE task_id = $1',
      [aiTaskId],
    );
    aiInspectionIds.push(...inspection.rows.map((row) => row.id));

    const jobs = await pool.query<{ createdAt: Date; dbNow: Date }>(
      `SELECT job.created_at AS "createdAt", now() AS "dbNow"
       FROM floorwalk.ai_review_jobs job
       JOIN floorwalk.inspection_items item ON item.id = job.inspection_item_id
       JOIN floorwalk.inspections inspection ON inspection.id = item.inspection_id
       WHERE inspection.task_id = $1`,
      [aiTaskId],
    );
    expect(jobs.rows.length).toBeGreaterThan(0);
    for (const row of jobs.rows)
      expect(driftMs(row)).toBeLessThanOrEqual(toleranceMs);
  });
});
