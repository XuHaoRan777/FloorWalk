import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  NotFoundException,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import type { Pool } from 'pg';
import { z } from 'zod';
import { DATABASE_POOL } from '../db/pool.provider.js';
import { TaskDecisionService } from '../services/task-decisions.js';
import { TaskSchedulerService } from '../services/task-scheduler.js';

const loopbackAddresses = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

type DemoHooks = {
  clock: {
    now: () => number;
    set: (iso: string) => string;
    advance: (milliseconds: number) => string;
  };
  manualItemIds: Set<string>;
};

// Same gate as the fake mailbox, plus the e2e preloads must be installed.
function requireHooks(request: Request): DemoHooks {
  if (
    process.env.NODE_ENV === 'production' ||
    !process.env.FW_SLOT ||
    !loopbackAddresses.has(request.socket.remoteAddress ?? '')
  )
    throw new NotFoundException();
  const hooks = (globalThis as { __floorwalkDemoHooks?: DemoHooks })
    .__floorwalkDemoHooks;
  if (!hooks) throw new NotFoundException();
  return hooks;
}

const moveSchema = z.union([
  z.object({ at: z.string().datetime({ offset: true }) }),
  z.object({ advanceMs: z.number().int().positive() }),
]);
const tickSchema = z.object({ orgId: z.string().uuid().optional() });
const manualSchema = z.object({ itemIds: z.array(z.string().uuid()) });

@Controller('api/testing')
export class TestingDemoController {
  constructor(
    @Inject(DATABASE_POOL) private readonly pool: Pool,
    @Inject(TaskSchedulerService)
    private readonly scheduler: TaskSchedulerService,
    @Inject(TaskDecisionService)
    private readonly decisions: TaskDecisionService,
  ) {}

  @Get('clock')
  read(@Req() request: Request) {
    return { now: new Date(requireHooks(request).clock.now()).toISOString() };
  }

  @Post('clock')
  @HttpCode(200)
  move(@Body() body: unknown, @Req() request: Request) {
    const { clock } = requireHooks(request);
    const input = moveSchema.parse(body);
    return {
      now: 'at' in input ? clock.set(input.at) : clock.advance(input.advanceMs),
    };
  }

  // Same steps as the scheduler's own 60s tick, run at the demo clock.
  @Post('clock/tick')
  @HttpCode(200)
  async tick(@Body() body: unknown, @Req() request: Request) {
    const { clock } = requireHooks(request);
    const { orgId } = tickSchema.parse(body ?? {});
    const now = new Date(clock.now());
    await this.scheduler.expireDueTasks(now);
    await this.decisions.processDueTasks(now);
    const organizations = orgId
      ? { rows: [{ id: orgId }] }
      : await this.pool.query<{ id: string }>(
          'SELECT id FROM floorwalk.organizations ORDER BY id',
        );
    for (const organization of organizations.rows)
      await this.scheduler.syncOrganizationToday(organization.id, now);
    return { now: now.toISOString() };
  }

  // Scopes the fake model failure to chosen items so only they turn manual.
  @Post('ai-failure')
  @HttpCode(200)
  manual(@Body() body: unknown, @Req() request: Request) {
    const { manualItemIds } = requireHooks(request);
    const { itemIds } = manualSchema.parse(body);
    manualItemIds.clear();
    for (const id of itemIds) manualItemIds.add(id);
    return { itemIds: [...manualItemIds] };
  }
}
