import { View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { MobileText } from './manager-ui';
import tokens from '../../mobile-tokens.json';

// 分数徽标：Figma 圆形分数徽标组件集 184:4（不及格 173:16、及格 184:2，总览 178:218）
// 与行内分数 178:221（b.css `.score-badge`、manager-record-detail.html 行内大数字）。
// 圆形：52×52 满圆，及格成功色、不及格危险色，白字文楷 Medium 20；
// 行内：浅描边圆角 10 的 44 高行，文楷 20 主色大数字后接说明。及格与否由调用方按判定结果给出，组件不按分数推断。
export function MobileScoreBadge({
  score,
  variant = 'round',
  result = 'fail',
  label,
  accessibilityLabel,
  style,
}: {
  score: number | null;
  variant?: 'round' | 'inline';
  result?: 'pass' | 'fail';
  label?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const value = score ?? '—';
  if (variant === 'inline') {
    return (
      <View
        accessibilityLabel={accessibilityLabel}
        style={[styles.inline, style]}
      >
        <MobileText
          role="number"
          size="xl"
          style={styles.inlineScore}
          tone="primary"
        >
          {value}
        </MobileText>
        {label ? (
          <MobileText
            numberOfLines={1}
            role="fixed"
            size="sm"
            style={styles.inlineLabel}
            tone="muted"
          >
            {label}
          </MobileText>
        ) : null}
      </View>
    );
  }
  return (
    <View
      accessibilityLabel={
        accessibilityLabel ??
        (score === null ? '巡检分数待判定' : `巡检分数 ${score} 分`)
      }
      accessibilityRole="text"
      style={[
        styles.round,
        {
          backgroundColor:
            score === null
              ? tokens.mobile.disabled
              : result === 'pass'
                ? tokens.mobile.success
                : tokens.mobile.danger,
        },
        style,
      ]}
    >
      <MobileText role="number" size="xl" style={styles.roundScore}>
        {value}
      </MobileText>
    </View>
  );
}

const styles = {
  round: {
    alignItems: 'center',
    borderRadius: tokens.mobileRadius.pill,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  roundScore: {
    color: tokens.mobile.surface,
    fontFamily: tokens.mobileFont.display.medium,
    lineHeight: 24,
  },
  inline: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    flexDirection: 'row',
    gap: tokens.mobileSpace.md,
    minHeight: 44,
    paddingHorizontal: tokens.mobileSpace.md,
  },
  inlineScore: { fontFamily: tokens.mobileFont.display.medium },
  inlineLabel: { flexShrink: 1 },
} satisfies Record<string, ViewStyle | TextStyle>;
