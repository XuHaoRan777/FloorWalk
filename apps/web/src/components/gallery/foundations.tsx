import { useEffect, useRef, useState } from 'react';
import { GallerySection, Specimen, SpecimenGrid } from './kit';

type Probe = {
  name: string;
  prop: 'color' | 'height' | 'borderTopLeftRadius' | 'fontSize';
};

const colorGroups: Array<{ title: string; note: string; names: string[] }> = [
  {
    title: '表面与文字',
    note: '纯白底、墨色正文；描边分「分隔线」与「控件描边」两档。',
    names: [
      '--fw-web-canvas',
      '--fw-web-surface',
      '--fw-web-ink',
      '--fw-web-muted',
      '--fw-web-line',
      '--fw-web-line-strong',
    ],
  },
  {
    title: '主色与选中',
    note: '主色 #1677FF；当前/已选只用浅底 + 主色文字一种表达。',
    names: [
      '--fw-web-primary',
      '--fw-web-primary-strong',
      '--fw-web-primary-active',
      '--fw-web-primary-soft',
      '--fw-web-primary-text',
      '--fw-web-selected-hover',
    ],
  },
  {
    title: '中性悬停与禁用',
    note: '可点悬停只有一种中性底；禁用底与悬停底同值、文字不同。',
    names: [
      '--fw-web-hover',
      '--fw-web-hover-strong',
      '--fw-web-disabled-background',
      '--fw-web-disabled-text',
      '--fw-web-disabled-line',
    ],
  },
  {
    title: '语义状态',
    note: '通过 / 警告 / 危险 / 改判四组，各带底、字、浅底三档。',
    names: [
      '--fw-web-success',
      '--fw-web-success-text',
      '--fw-web-success-tint',
      '--fw-web-warning',
      '--fw-web-warning-text',
      '--fw-web-warning-tint',
      '--fw-web-danger',
      '--fw-web-danger-text',
      '--fw-web-danger-tint',
      '--fw-web-danger-strong',
      '--fw-web-change',
      '--fw-web-change-text',
      '--fw-web-change-tint',
    ],
  },
  {
    title: '焦点与品牌资产',
    note: 'Logo 描边与圆点经 --fw-primary / --fw-accent 别名保留，不随新主色走。',
    names: ['--fw-web-focus', '--fw-web-brand-stroke', '--fw-web-brand-dot'],
  },
];

const lengthProbes: Probe[] = [
  { name: '--fw-web-control-height', prop: 'height' },
  { name: '--fw-web-control-height-sm', prop: 'height' },
  { name: '--fw-web-control-height-lg', prop: 'height' },
  { name: '--fw-web-row-min-height', prop: 'height' },
  { name: '--fw-web-radius-control', prop: 'borderTopLeftRadius' },
  { name: '--fw-web-radius-card', prop: 'borderTopLeftRadius' },
  { name: '--fw-web-radius-tag', prop: 'borderTopLeftRadius' },
  { name: '--fw-web-space-1', prop: 'height' },
  { name: '--fw-web-space-2', prop: 'height' },
  { name: '--fw-web-space-3', prop: 'height' },
  { name: '--fw-web-space-4', prop: 'height' },
  { name: '--fw-web-space-5', prop: 'height' },
  { name: '--fw-web-space-6', prop: 'height' },
  { name: '--fw-web-space-8', prop: 'height' },
  { name: '--fw-web-space-10', prop: 'height' },
  { name: '--fw-web-space-6px', prop: 'height' },
  { name: '--fw-web-text-xs', prop: 'fontSize' },
  { name: '--fw-web-text-sm', prop: 'fontSize' },
  { name: '--fw-web-text-base', prop: 'fontSize' },
  { name: '--fw-web-text-lg', prop: 'fontSize' },
  { name: '--fw-web-text-xl', prop: 'fontSize' },
  { name: '--fw-web-text-2xl', prop: 'fontSize' },
  { name: '--fw-web-text-display', prop: 'fontSize' },
];

const colorProbes: Probe[] = colorGroups.flatMap((group) =>
  group.names.map((name): Probe => ({ name, prop: 'color' })),
);

const allProbes: Probe[] = [...colorProbes, ...lengthProbes];

function toHex(value: string) {
  // color-mix 在 Chrome 里序列化成 color(srgb …)，统一显示成 hex
  const srgb = value.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/);
  if (srgb) {
    return `#${[srgb[1], srgb[2], srgb[3]]
      .map((part) =>
        Math.round(Number(part) * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
      .toUpperCase()}`;
  }
  const parts = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!parts) return value;
  return `#${[parts[1], parts[2], parts[3]]
    .map((part) => Number(part).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

/** 浏览器算出的变量值：颜色经探针解析 color-mix，长度解析成 px。 */
function useResolvedTokens() {
  const probeRef = useRef<HTMLDivElement>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    const probe = probeRef.current;
    if (!probe) return;
    const next: Record<string, string> = {};
    for (const { name, prop } of allProbes) {
      probe.style[prop] = `var(${name})`;
      next[name] = getComputedStyle(probe)[prop];
    }
    probe.style.cssText = '';
    setValues(next);
  }, []);
  return { probeRef, values };
}

export function PaletteSection() {
  const { probeRef, values } = useResolvedTokens();
  return (
    <GallerySection
      id="palette"
      title="色板"
      description="全部取自 apps/web/src/styles/web-tokens.css，颜色一律别名到 packages/tokens 的 --fw-mobile-*；下面的色值由浏览器算出，不是抄来的。"
    >
      <div ref={probeRef} className="fw-token-probe" aria-hidden="true" />
      <div className="fw-gallery__stack">
        {colorGroups.map((group) => (
          <div key={group.title} className="fw-palette-group">
            <h3 className="fw-gallery__subtitle">{group.title}</h3>
            <p className="fw-gallery__desc">{group.note}</p>
            <div className="fw-palette">
              {group.names.map((name) => (
                <div key={name} className="fw-swatch">
                  <span
                    className="fw-swatch__chip"
                    style={{ background: `var(${name})` }}
                  />
                  <span className="fw-swatch__name">
                    {name.replace('--fw-web-', '')}
                  </span>
                  <span className="fw-swatch__value">
                    {values[name] ? toHex(values[name]) : '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </GallerySection>
  );
}

export function TypeSection() {
  return (
    <GallerySection
      id="type"
      title="字体"
      description="标题与大数字用 LXGW WenKai GB（Regular / Medium 两档），正文用 IBM Plex Sans；只在 .fw-web-next 作用域内生效。"
    >
      <SpecimenGrid className="fw-spec-grid--two">
        <Specimen label="标题 · 文楷 Medium" note="h1 24px / h2 20px / h3 16px，字重 500">
          <div className="fw-type-stack">
            <span className="fw-type-h1">审核队列</span>
            <span className="fw-type-h2">待人工任务</span>
            <span className="fw-type-h3">冷柜温度</span>
          </div>
        </Specimen>
        <Specimen label="大数字 · 文楷 Regular" note="30px，字重 400，等宽数字">
          <div className="fw-type-stack">
            <span className="fw-web-number fw-type-number">88</span>
            <span className="fw-web-number fw-type-number-sm">12 / 14</span>
          </div>
        </Specimen>
        <Specimen label="正文 · IBM Plex Sans" note="14px 正文、12px 辅助、11px 角标">
          <div className="fw-type-stack">
            <span className="fw-type-body">
              冷柜温度高于 8℃，需当场复核并补拍温度标签。
            </span>
            <span className="fw-type-caption">
              YP-001 · 开店检查 · 2026-12-01 · 提交于 09:24
            </span>
            <span className="fw-type-micro">待我处理 3</span>
          </div>
        </Specimen>
        <Specimen label="中英混排与数字" note="同一行内中文回退与 tabular-nums">
          <div className="fw-type-stack">
            <span className="fw-type-body">
              AI 判定 pass · 置信度 0.82 · 门店 YP-003
            </span>
            <span className="fw-type-body fw-type-numbers">
              0123456789 · 88 分 · 100 分
            </span>
          </div>
        </Specimen>
      </SpecimenGrid>
    </GallerySection>
  );
}

export function DensitySection() {
  const { probeRef, values } = useResolvedTokens();
  const rows = lengthProbes.filter((probe) => probe.prop !== 'fontSize');
  const sizes = lengthProbes.filter((probe) => probe.prop === 'fontSize');
  return (
    <GallerySection
      id="density"
      title="桌面密度"
      description="正文 14px、默认控件 32px、小控件 24px、控件圆角 6px、卡片圆角 8px；数值全部来自变量，页面不写死。"
    >
      <div ref={probeRef} className="fw-token-probe" aria-hidden="true" />
      <SpecimenGrid className="fw-spec-grid--three">
        <Specimen label="控件高度" note="32 / 24 / 40，按钮与输入同高">
          <div className="fw-density-row">
            <span className="fw-density-box fw-density-box--default">32</span>
            <span className="fw-density-box fw-density-box--sm">24</span>
            <span className="fw-density-box fw-density-box--lg">40</span>
          </div>
        </Specimen>
        <Specimen label="圆角" note="控件 6 / 卡片 8 / 标签 4">
          <div className="fw-density-row">
            <span className="fw-density-radius fw-density-radius--control">
              6
            </span>
            <span className="fw-density-radius fw-density-radius--card">8</span>
            <span className="fw-density-radius fw-density-radius--tag">4</span>
          </div>
        </Specimen>
        <Specimen label="间距刻度" note="4 / 8 / 12 / 16 / 20 / 24 / 32 / 40，另有 6px 档">
          <div className="fw-density-scale">
            {[1, 2, 3, 4, 5, 6, 8, 10].map((step) => (
              <span key={step} className="fw-density-scale__item">
                <span
                  className="fw-density-scale__bar"
                  style={{ width: `var(--fw-web-space-${step})` }}
                />
                <span className="fw-density-scale__label">{step}</span>
              </span>
            ))}
          </div>
        </Specimen>
      </SpecimenGrid>
      <SpecimenGrid className="fw-spec-grid--one">
        <Specimen label="变量实测值" note="左侧变量名，右侧浏览器算出的值">
          <dl className="fw-density-list fw-density-list--wide">
            {[...sizes, ...rows].map((probe) => (
              <div key={probe.name} className="fw-density-list__row">
                <dt>{probe.name.replace('--fw-web-', '')}</dt>
                <dd>{values[probe.name] ?? '—'}</dd>
              </div>
            ))}
          </dl>
        </Specimen>
      </SpecimenGrid>
    </GallerySection>
  );
}
