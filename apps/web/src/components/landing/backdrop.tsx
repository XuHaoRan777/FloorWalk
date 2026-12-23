import { useId } from 'react';

type Tone = 'on-primary' | 'on-soft' | 'on-ink';

// 品牌母题「巡检动线」：点阵 + 一条经过检查点的路线，静态、不持续运动（product.md「样式」）。
// 每块底板用不同路线，避免几屏长得一样；viewBox 用 slice 铺满，圆点不变形。
const routes = {
  hero: {
    path: 'M-20 470H120V300h170V90h230v120h140',
    points: [
      [120, 300],
      [290, 90],
      [520, 210],
    ],
  },
  flow: {
    path: 'M60 540V380h140V120h260v200h200',
    points: [
      [60, 380],
      [200, 120],
      [460, 320],
    ],
  },
  board: {
    path: 'M-20 100h200v300h300V60h220',
    points: [
      [180, 100],
      [180, 400],
      [480, 60],
    ],
  },
  band: {
    path: 'M-20 420h260V140h360v180h420',
    points: [
      [240, 420],
      [240, 140],
      [600, 320],
    ],
  },
  cta: {
    path: 'M-20 400H180V220h260V80h220',
    points: [
      [180, 400],
      [440, 220],
      [660, 80],
    ],
  },
} as const;

export function StageBackdrop({
  tone,
  route,
}: {
  tone: Tone;
  route: keyof typeof routes;
}) {
  const id = useId();
  const { path, points } = routes[route];
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="fw-landing-backdrop"
      data-tone={tone}
      viewBox="0 0 640 520"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id={id} width="22" height="22" patternUnits="userSpaceOnUse">
          <circle
            cx="11"
            cy="11"
            r="1.3"
            className="fw-landing-backdrop__dot"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
      <path d={path} className="fw-landing-backdrop__route" />
      {points.map(([x, y]) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r="7"
          className="fw-landing-backdrop__point"
        />
      ))}
    </svg>
  );
}
