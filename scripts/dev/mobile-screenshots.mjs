import { spawnSync } from 'node:child_process';
import path from 'node:path';

// Fixture: --slot 1 --out .visual/audit/before --routes manager:/today,admin:/admin/today
// Demo: --slot 1 --data demo [--check-db]
const args = process.argv.slice(2);
const valueAfter = (name, fallback) => {
  const index = args.indexOf(name);
  return index < 0 ? fallback : args[index + 1];
};
const slot = valueAfter('--slot', process.env.FW_SLOT);
const mode = valueAfter('--data', 'fixture');
const routes = valueAfter('--routes', '');
if (!['1', '2', '3'].includes(slot) || !['fixture', 'demo'].includes(mode)) {
  throw new Error('请指定 --slot 1|2|3 和有效的 --data fixture|demo。');
}
if (mode === 'fixture' && !routes) throw new Error('fixture 模式需要 --routes。');
const demo = mode === 'demo';
const output = valueAfter('--out', demo
  ? '.visual/demo-day/screenshots'
  : '.visual/audit/screenshots');
const env = { ...process.env, FW_SLOT: slot, FW_SCREENSHOT_MODE: mode,
  FW_SCREENSHOT_ROUTES: routes, FW_SCREENSHOT_OUTPUT: output };
if (demo) {
  if (slot !== '1') throw new Error('演示截图固定使用 FW_SLOT=1。');
  if (!env.DATABASE_URL) {
    process.loadEnvFile(process.env.FLOORWALK_ENV_FILE ?? path.resolve('apps/api/.env.development'));
  }
  const url = new URL(process.env.DATABASE_URL);
  url.pathname = '/floorwalk_e2e_1';
  env.DATABASE_URL = url.toString();
  env.STORAGE_DRIVER = 'local';
  console.log(`演示截图目标库：${url.pathname.slice(1)}（FW_SLOT=1）`);
  if (args.includes('--check-db')) process.exit(0);
}
const result = spawnSync('pnpm', [
  'exec', 'playwright', 'test', '--config=tests/playwright.mobile.config.ts',
  demo ? 'tests/mobile/demo-screenshots.spec.ts' : 'tests/mobile/screenshot-routes.spec.ts',
], { stdio: 'inherit', shell: process.platform === 'win32', env });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
