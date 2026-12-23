import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { createPool } from '../../apps/api/src/db/client.js';
import path from 'node:path';

export default async function globalSetup() {
  const envFile =
    process.env.FLOORWALK_ENV_FILE ?? path.resolve('apps/api/.env.development');
  if (fs.existsSync(envFile)) process.loadEnvFile(envFile);
  const slot = Number(process.env.FW_SLOT);
  const apiPort = 3100 + slot * 10;
  const databaseUrl = new URL(process.env.DATABASE_URL ?? '');
  databaseUrl.pathname = `/floorwalk_e2e_${slot}`;
  const env = {
    ...process.env,
    FW_SLOT: String(slot),
    PORT: String(apiPort),
    HOST: '127.0.0.1',
    DATABASE_URL: databaseUrl.toString(),
    STORAGE_DIR: path.resolve(`apps/api/.e2e/slot-${slot}/storage`),
  };
  if (process.env.FW_SCREENSHOT_MODE === 'demo') {
    if (slot !== 1 || databaseUrl.pathname !== '/floorwalk_e2e_1') {
      throw new Error('演示截图只允许重置槽位 1。');
    }
    const pool = createPool(env.DATABASE_URL);
    try {
      const { rows } = await pool.query('SELECT current_database() AS name');
      console.log(`seed 前实连核对目标库：${rows[0].name}`);
      if (rows[0].name !== 'floorwalk_e2e_1') {
        throw new Error('连接的数据库与指定槽位不一致，已停止。');
      }
    } finally {
      await pool.end();
    }
    process.env.DATABASE_URL = env.DATABASE_URL;
  }
  // 数据库重置的同时清空本槽存储：seed 只 TRUNCATE 库，历次运行上传的照片
  // 会变成孤儿文件堆积。路径由 slot 推导，并核对仍在本槽目录内才删。
  const slotRoot = path.resolve(`apps/api/.e2e/slot-${slot}`);
  const storageDir = env.STORAGE_DIR;
  if (
    !Number.isInteger(slot) ||
    slot < 1 ||
    slot > 3 ||
    storageDir !== path.join(slotRoot, 'storage')
  ) {
    throw new Error(`存储清理路径不在槽位 ${slot} 内，已停止：${storageDir}`);
  }
  fs.rmSync(storageDir, { recursive: true, force: true });
  fs.mkdirSync(storageDir, { recursive: true });
  console.log(`已清空槽位 ${slot} 存储：${storageDir}`);
  execSync('pnpm --filter @apps/api db:migrate', {
    env,
    stdio: 'inherit',
    shell: true,
  });
  execSync('pnpm --filter @apps/api db:seed', {
    env,
    stdio: 'inherit',
    shell: true,
  });
}
