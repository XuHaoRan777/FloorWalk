import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { AppModule } from '../app.module.js';
import { createPool } from '../db/client.js';
import { runMigrations } from '../db/migrate.js';
import { seedDatabase } from '../db/seed.js';
import { HttpErrorFilter } from '../filters/http-exception.filter.js';
import { LocalStorageDriver } from '../storage/local.js';

describe('inspection chat authorization', () => {
  let app: NestExpressApplication;
  let pool: ReturnType<typeof createPool>;
  let inspectorCookie: string;
  let hqCookie: string;
  let passedInspectionId: string;
  let otherSiteInspectionId: string;
  let otherOrgInspectionId: string;
  const createdMessageIds: string[] = [];
  const createdNotificationIds: string[] = [];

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
    inspectorCookie = await login('manager2@northbean.example');
    hqCookie = await login('hq@northbean.example');

    const inspections = await pool.query<{ id: string; code: string }>(
      `SELECT i.id, s.code
       FROM floorwalk.inspections i
       JOIN floorwalk.sites s ON s.id = i.site_id
       WHERE (s.code = 'NB-001' AND i.status = 'passed')
          OR (s.code = 'NB-002' AND i.status = 'rework')
       ORDER BY i.created_at DESC`,
    );
    passedInspectionId = inspections.rows.find(
      (row) => row.code === 'NB-001',
    )!.id;
    otherSiteInspectionId = inspections.rows.find(
      (row) => row.code === 'NB-002',
    )!.id;
    const otherOrg = await pool.query<{ id: string }>(
      `SELECT i.id FROM floorwalk.inspections i JOIN floorwalk.sites s ON s.id = i.site_id WHERE s.code = 'DEMO2-001' LIMIT 1`,
    );
    otherOrgInspectionId = otherOrg.rows[0].id;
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
      await pool.query('DELETE FROM floorwalk.sessions');
    } finally {
      await pool.end();
      await app.close();
    }
  });

  it('allows admin writes within their organization and keeps reads scoped', async () => {
    await request(app.getHttpServer())
      .get(`/api/inspections/${passedInspectionId}/messages`)
      .set('Cookie', hqCookie)
      .expect(200);
    const expectedRecipients = await pool.query<{ userId: string }>(
      `SELECT recipient.id AS "userId"
       FROM floorwalk.inspections inspection
       JOIN floorwalk.sites site ON site.id = inspection.site_id
       JOIN floorwalk.users sender ON sender.org_id = site.org_id
         AND sender.login_name = 'hq@northbean.example'
       JOIN floorwalk.users recipient ON recipient.org_id = site.org_id
         AND (recipient.role = 'admin' OR recipient.site_id = site.id)
       WHERE inspection.id = $1 AND recipient.id <> sender.id`,
      [passedInspectionId],
    );
    const notificationsBefore = await pool.query<{ id: string }>(
      `SELECT id FROM floorwalk.notifications
       WHERE type = 'chat_message' AND payload_json->>'inspectionId' = $1`,
      [passedInspectionId],
    );
    const sent = await request(app.getHttpServer())
      .post(`/api/inspections/${passedInspectionId}/messages`)
      .set('Cookie', hqCookie)
      .field('text', '管理员回复')
      .expect(201);
    createdMessageIds.push(sent.body.id as string);
    expect(sent.body.role).toBe('admin');
    const addedNotifications = await pool.query<{
      id: string;
      userId: string;
      payload: { inspectionId: string };
    }>(
      `SELECT id, user_id AS "userId", payload_json AS payload
       FROM floorwalk.notifications
       WHERE type = 'chat_message' AND payload_json->>'inspectionId' = $1
         AND id <> ALL($2::uuid[])`,
      [passedInspectionId, notificationsBefore.rows.map((row) => row.id)],
    );
    createdNotificationIds.push(
      ...addedNotifications.rows.map((row) => row.id),
    );
    expect(addedNotifications.rows.map((row) => row.userId).sort()).toEqual(
      expectedRecipients.rows.map((row) => row.userId).sort(),
    );
    expect(addedNotifications.rows).toHaveLength(
      expectedRecipients.rowCount ?? 0,
    );
    expect(addedNotifications.rows[0]?.payload).toEqual({
      inspectionId: passedInspectionId,
    });
    await request(app.getHttpServer())
      .get(`/api/inspections/${otherOrgInspectionId}/messages`)
      .set('Cookie', hqCookie)
      .expect(404);
    await request(app.getHttpServer())
      .post(`/api/inspections/${otherOrgInspectionId}/messages`)
      .set('Cookie', hqCookie)
      .field('text', '越权消息')
      .expect(404);

    await request(app.getHttpServer())
      .get(`/api/inspections/${otherSiteInspectionId}/messages`)
      .set('Cookie', inspectorCookie)
      .expect(404);
    await request(app.getHttpServer())
      .post(`/api/inspections/${otherSiteInspectionId}/messages`)
      .set('Cookie', inspectorCookie)
      .field('text', '跨店消息')
      .expect(404);
    await request(app.getHttpServer())
      .post(`/api/inspections/${passedInspectionId}/messages`)
      .field('text', '未登录消息')
      .expect(401);
  });

  it('allows the assigned inspector to send after the inspection is closed', async () => {
    const notificationsBefore = await pool.query<{ id: string }>(
      `SELECT id FROM floorwalk.notifications
       WHERE type = 'chat_message' AND payload_json->>'inspectionId' = $1`,
      [passedInspectionId],
    );
    const response = await request(app.getHttpServer())
      .post(`/api/inspections/${passedInspectionId}/messages`)
      .set('Cookie', inspectorCookie)
      .field('text', '结束状态仍可留言。')
      .expect(201);
    createdMessageIds.push(response.body.id as string);
    expect(response.body.body).toBe('结束状态仍可留言。');

    const persisted = await pool.query(
      'SELECT id FROM floorwalk.chat_messages WHERE id = $1 AND inspection_id = $2',
      [response.body.id, passedInspectionId],
    );
    expect(persisted.rows).toHaveLength(1);
    const recipients = await pool.query<{ id: string; userId: string }>(
      `SELECT id, user_id AS "userId" FROM floorwalk.notifications
       WHERE type = 'chat_message' AND payload_json->>'inspectionId' = $1
         AND id <> ALL($2::uuid[])`,
      [passedInspectionId, notificationsBefore.rows.map((row) => row.id)],
    );
    createdNotificationIds.push(...recipients.rows.map((row) => row.id));
    expect(recipients.rows.map((row) => row.userId)).not.toContain(
      response.body.authorId,
    );
    expect(recipients.rows.length).toBeGreaterThan(0);
  });

  it('rolls back the message and removes its image when signing fails', async () => {
    const before = await pool.query(
      'SELECT id FROM floorwalk.chat_messages WHERE inspection_id = $1 ORDER BY id',
      [passedInspectionId],
    );
    const notificationsBefore = await pool.query(
      `SELECT id FROM floorwalk.notifications
       WHERE type = 'chat_message' AND payload_json->>'inspectionId' = $1`,
      [passedInspectionId],
    );
    const signing = vi
      .spyOn(LocalStorageDriver.prototype, 'signedUrl')
      .mockRejectedValueOnce(new Error('storage signing failed'));
    const deletion = vi.spyOn(LocalStorageDriver.prototype, 'delete');
    let writtenKey: string | undefined;
    try {
      await request(app.getHttpServer())
        .post(`/api/inspections/${passedInspectionId}/messages`)
        .set('Cookie', inspectorCookie)
        .attach('file', Buffer.from('chat-image'), {
          filename: 'chat.png',
          contentType: 'image/png',
        })
        .expect(500);
      writtenKey = deletion.mock.calls[0]?.[0];
      expect(writtenKey).toContain(`/chat/${passedInspectionId}/`);
      await expect(new LocalStorageDriver().get(writtenKey!)).rejects.toThrow();
      const after = await pool.query(
        'SELECT id FROM floorwalk.chat_messages WHERE inspection_id = $1 ORDER BY id',
        [passedInspectionId],
      );
      expect(after.rows).toEqual(before.rows);
      const notificationsAfter = await pool.query(
        `SELECT id FROM floorwalk.notifications
         WHERE type = 'chat_message' AND payload_json->>'inspectionId' = $1`,
        [passedInspectionId],
      );
      expect(notificationsAfter.rows).toEqual(notificationsBefore.rows);
    } finally {
      signing.mockRestore();
      deletion.mockRestore();
      if (writtenKey) await new LocalStorageDriver().delete(writtenKey);
    }
  });
});
