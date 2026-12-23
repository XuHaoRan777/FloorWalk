import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Demo screenshots need a fixed business day. The DI clock token stays bound to
// real time in app.module.ts; only this e2e entry swaps the process clock.
const slot = Number(process.env.FW_SLOT);
if (!Number.isInteger(slot) || slot < 1 || slot > 3)
  throw new Error('演示时钟只能在 e2e 槽位运行。');
if (process.env.NODE_ENV === 'production')
  throw new Error('演示时钟不能在生产环境运行。');
const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
);
const entry = path.resolve(process.argv[1] ?? '');
const apiEntries = [
  path.join(root, `apps/api/.e2e/slot-${slot}/dist/main.js`),
  path.join(root, 'apps/api/dist/main.js'),
];
if (apiEntries.includes(entry)) {
  const RealDate = globalThis.Date;
  let virtualMs = null;
  class DemoDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) super(virtualMs === null ? RealDate.now() : virtualMs);
      else super(...args);
    }
    static now() {
      return virtualMs === null ? RealDate.now() : virtualMs;
    }
  }
  // Moving backwards would reorder created_at rows; ties are rejected too so
  // every event lands on its own timestamp (ORDER BY created_at, id).
  const move = (ms) => {
    if (!Number.isFinite(ms)) throw new Error('演示时钟目标时刻无效。');
    if (virtualMs !== null && ms <= virtualMs)
      throw new Error('演示时钟只能向前推进，且不能停在同一毫秒。');
    virtualMs = ms;
    return new RealDate(ms).toISOString();
  };
  globalThis.__floorwalkDemoHooks = {
    manualItemIds: (globalThis.__floorwalkFakeAiFailureItemIds ??= new Set()),
    clock: {
      now: () => DemoDate.now(),
      set: (iso) => move(RealDate.parse(iso)),
      advance: (milliseconds) => move(DemoDate.now() + milliseconds),
    },
  };
  // Only explicit ticks may advance business state, otherwise the background
  // 60s sync would settle tasks at arbitrary demo timestamps.
  const realSetInterval = globalThis.setInterval;
  globalThis.setInterval = (handler, delay, ...rest) => {
    if (delay !== 60_000) return realSetInterval(handler, delay, ...rest);
    const idle = setTimeout(() => {}, 0);
    idle.unref();
    return idle;
  };
  globalThis.Date = DemoDate;
} else if (entry !== path.join(root, 'scripts/dev/proc.mjs')) {
  throw new Error('演示时钟只能由测试 API 或槽位起停脚本启动。');
}
