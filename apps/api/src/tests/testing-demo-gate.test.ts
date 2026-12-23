import { afterAll, beforeAll, describe, it } from 'vitest';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { AppModule } from '../app.module.js';
import { HttpErrorFilter } from '../filters/http-exception.filter.js';

type Hooks = {
  clock: { now: () => number; set: (iso: string) => string; advance: (ms: number) => string };
  manualItemIds: Set<string>;
};
const hooksKey = '__floorwalkDemoHooks';
const carrier = globalThis as unknown as Record<string, unknown>;

// AC-10: the demo control surface must stay unreachable outside a demo run.
describe('FW-052 testing demo gate', () => {
  let app: NestExpressApplication;
  const originalEnv = { NODE_ENV: process.env.NODE_ENV, FW_SLOT: process.env.FW_SLOT };
  const originalHooks = carrier[hooksKey];
  let spoofRemote = false;

  const installHooks = () => {
    const hooks: Hooks = {
      clock: {
        now: () => Date.now(),
        set: (iso) => iso,
        advance: () => new Date().toISOString(),
      },
      manualItemIds: new Set<string>(),
    };
    carrier[hooksKey] = hooks;
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    app.useGlobalFilters(new HttpErrorFilter());
    app.use((req: { socket: object }, _res: unknown, next: () => void) => {
      if (spoofRemote)
        Object.defineProperty(req.socket, 'remoteAddress', {
          value: '203.0.113.9',
          configurable: true,
        });
      next();
    });
    await app.init();
  }, 60000);

  afterAll(async () => {
    process.env.NODE_ENV = originalEnv.NODE_ENV;
    process.env.FW_SLOT = originalEnv.FW_SLOT;
    if (originalHooks === undefined) delete carrier[hooksKey];
    else carrier[hooksKey] = originalHooks;
    await app.close();
  });

  const routes = [
    { method: 'get' as const, path: '/api/testing/clock', body: undefined },
    { method: 'post' as const, path: '/api/testing/clock', body: { advanceMs: 1000 } },
    { method: 'post' as const, path: '/api/testing/clock/tick', body: {} },
    { method: 'post' as const, path: '/api/testing/ai-failure', body: { itemIds: [] } },
  ];

  it('returns 404 on every route when the demo preload is absent', async () => {
    process.env.NODE_ENV = 'development';
    process.env.FW_SLOT = '2';
    delete carrier[hooksKey];
    for (const route of routes) {
      const call = request(app.getHttpServer())[route.method](route.path);
      await (route.body === undefined ? call : call.send(route.body)).expect(404);
    }
  });

  it('returns 404 on every route when NODE_ENV is production', async () => {
    installHooks();
    process.env.NODE_ENV = 'production';
    process.env.FW_SLOT = '2';
    for (const route of routes) {
      const call = request(app.getHttpServer())[route.method](route.path);
      await (route.body === undefined ? call : call.send(route.body)).expect(404);
    }
  });

  it('returns 404 on every route when FW_SLOT is missing', async () => {
    installHooks();
    process.env.NODE_ENV = 'development';
    delete process.env.FW_SLOT;
    for (const route of routes) {
      const call = request(app.getHttpServer())[route.method](route.path);
      await (route.body === undefined ? call : call.send(route.body)).expect(404);
    }
  });

  it('returns 404 on every route from a non-loopback address', async () => {
    installHooks();
    process.env.NODE_ENV = 'development';
    process.env.FW_SLOT = '2';
    spoofRemote = true;
    try {
      for (const route of routes) {
        const call = request(app.getHttpServer())[route.method](route.path);
        await (route.body === undefined ? call : call.send(route.body)).expect(404);
      }
    } finally {
      spoofRemote = false;
    }
  });

  it('opens only when hooks, slot, non-production and loopback all hold', async () => {
    installHooks();
    process.env.NODE_ENV = 'development';
    process.env.FW_SLOT = '2';
    await request(app.getHttpServer()).get('/api/testing/clock').expect(200);
    await request(app.getHttpServer())
      .post('/api/testing/ai-failure')
      .send({ itemIds: [] })
      .expect(200);
  });
});
