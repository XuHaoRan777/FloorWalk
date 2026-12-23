import { useTabColors as useBaseTabColors } from './use-tab-colors.ts';

// Web 覆盖：先展开 native 版结果，只覆盖不同的键（mobile* 颜色改用 CSS 变量，
// 以便 Expo Web 的 CSS 互操作与 tokens.css 单一来源）；其余键与 native 版共用一份。
export function useTabColors() {
  return {
    ...useBaseTabColors(),
    mobileBackground: 'var(--fw-mobile-background)',
    mobileSurface: 'var(--fw-mobile-surface)',
    mobileForeground: 'var(--fw-mobile-foreground)',
    mobileMuted: 'var(--fw-mobile-muted-foreground)',
    mobileBorder: 'var(--fw-mobile-border)',
    mobileRoute: 'var(--fw-mobile-route)',
    mobileRouteStrong: 'var(--fw-mobile-route-strong)',
    mobileSuccess: 'var(--fw-mobile-success)',
    mobileSuccessBackground: 'var(--fw-mobile-success-background)',
    mobileWarning: 'var(--fw-mobile-warning)',
    mobileWarningBackground: 'var(--fw-mobile-warning-background)',
    mobileDanger: 'var(--fw-mobile-danger)',
    mobileDangerBackground: 'var(--fw-mobile-danger-background)',
    mobilePressedBackground: 'var(--fw-mobile-pressed-background)',
    mobileDisabledBackground: 'var(--fw-mobile-disabled-background)',
    mobileDisabledForeground: 'var(--fw-mobile-disabled-foreground)',
    mobilePrimary: 'var(--fw-mobile-primary)',
    mobilePrimaryText: 'var(--fw-mobile-primary-text)',
    mobilePrimarySoft: 'var(--fw-mobile-primary-soft)',
    mobileLogoMarkStroke: 'var(--fw-mobile-logo-mark-stroke)',
    mobileLogoDot: 'var(--fw-mobile-logo-dot)',
    // 管理员底栏字号属步骤六；Web 现状不引入该键，保持展开前行为。
    mobileTabTextSize: undefined,
    foreground: 'var(--fw-foreground)',
  };
}
