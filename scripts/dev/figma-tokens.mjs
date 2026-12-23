import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 只读同目录的 Figma 变量快照。Professional 套餐没有变量 REST 接口，
// 改 Figma 变量后先用官方远程 MCP 的 use_figma 重新导出快照，再跑本脚本。
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const snapshot = JSON.parse(readFileSync(path.join(here, 'figma-variables.json'), 'utf8'));

// 只生成 --fw-mobile-* 颜色段。Figma 的 code syntax 写的是共享 --fw-*，
// 共享名仍被 Web 与 Mobile 管理员底栏使用，本脚本不生成、不改共享名。
// 生成段的变量名不能改：Web 的 web-tokens.css 与 native.json 都在按名别名。
const mobileTokens = [
  [
    "background",
    "color/white"
  ],
  [
    "surface",
    "color/white"
  ],
  [
    "foreground",
    "color/ink"
  ],
  [
    "muted-foreground",
    "color/muted"
  ],
  [
    "border",
    "color/line"
  ],
  [
    "input",
    "color/border-secondary"
  ],
  [
    "primary",
    "color/primary"
  ],
  [
    "primary-pressed",
    "color/primary-pressed"
  ],
  [
    "primary-soft",
    "color/primary-soft"
  ],
  [
    "primary-text",
    "color/primary-text"
  ],
  [
    "primary-tint",
    "color/primary-tint"
  ],
  [
    "route",
    "color/primary"
  ],
  [
    "route-strong",
    "color/primary-pressed"
  ],
  [
    "success",
    "color/success"
  ],
  [
    "success-text",
    "color/success-text"
  ],
  [
    "success-tint",
    "color/success-tint"
  ],
  [
    "success-background",
    "color/success-tint"
  ],
  [
    "warning",
    "color/warning"
  ],
  [
    "warning-text",
    "color/warning-text"
  ],
  [
    "warning-tint",
    "color/warning-tint"
  ],
  [
    "warning-background",
    "color/warning-tint"
  ],
  [
    "danger",
    "color/danger"
  ],
  [
    "danger-text",
    "color/danger-text"
  ],
  [
    "danger-tint",
    "color/danger-tint"
  ],
  [
    "danger-background",
    "color/danger-tint"
  ],
  [
    "change",
    "color/change"
  ],
  [
    "change-text",
    "color/change-text"
  ],
  [
    "change-tint",
    "color/change-tint"
  ],
  [
    "pressed-background",
    "color/primary-soft"
  ],
  [
    "disabled-background",
    "color/group"
  ],
  [
    "disabled-foreground",
    "color/disabled-text"
  ],
  [
    "disabled",
    "color/disabled"
  ],
  [
    "overlay",
    "color/ink"
  ],
  [
    "logo-mark-stroke",
    "logo-mark-stroke"
  ],
  [
    "logo-dot",
    "logo-dot"
  ]
];

const byName = new Map(snapshot.variables.map((entry) => [entry.name, entry]));
const missing = mobileTokens.filter(([, source]) => !byName.has(source)).map(([, source]) => source);
if (missing.length) throw new Error('快照缺少变量：' + [...new Set(missing)].join('、'));

const lines = mobileTokens.map(([token, source]) => {
  const value = byName.get(source).resolved;
  if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value))
    throw new Error('变量 ' + source + ' 不是六位颜色：' + JSON.stringify(value));
  return '    --fw-mobile-' + token + ': ' + value.toLowerCase() + ';';
});

const START = '    /* 以下由 scripts/dev/figma-tokens.mjs 生成，勿手改 */';
const END = '    /* 生成结束 */';
const target = path.join(root, 'packages/tokens/tokens.css');
const source = readFileSync(target, 'utf8');
const from = source.indexOf(START);
const to = source.indexOf(END);
if (from < 0 || to < 0 || to < from)
  throw new Error('tokens.css 缺少生成段标记，拒绝写入。');
const next =
  source.slice(0, from + START.length + 1) + lines.join('\n') + '\n' + source.slice(to);
writeFileSync(target, next, 'utf8');
console.log('已更新 packages/tokens/tokens.css 生成段，' + lines.length + ' 个 --fw-mobile-* 颜色');

// tokens.css 是唯一来源，native.json 必须跟着刷新，否则原生端停在旧值。
const native = spawnSync(process.execPath, ['packages/tokens/generate-native.mjs'], {
  cwd: root,
  stdio: 'inherit',
});
if (native.status !== 0) process.exit(native.status ?? 1);
console.log('已刷新 packages/tokens/native.json');
console.log(
  '提醒：Expo Web 上改了 tokens.css 要重启 Metro 才生效（proc.mjs stop/start metro），' +
    '热重载和浏览器刷新都不重新转换 CSS；原生端读 native.json 不受影响。',
);
