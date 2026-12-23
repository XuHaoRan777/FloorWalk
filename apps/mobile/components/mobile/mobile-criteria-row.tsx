import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import tokens from '../../mobile-tokens.json';
import { MobileText } from './manager-ui';

export type MobileCriteriaRowState = 'default' | 'current' | 'completed';

// 检查项行：Figma 239:328（默认 / 当前项 / 已完成），来源 b.css `.criteria-row`。
// block：编号文楷 16、名称 12/600、要求说明 11 次级字，列间 12、上下 12、顶分隔线；
//   当前项浅蓝底＋主色描边，已完成浅绿底＋成功描边，编号与名称随状态变色。
// inline：当前任务帧 697:2 的条目标题行（`.inspection-item__heading`），
//   编号 14 次级字与名称 14/600 间距 8（step4 小9），尾部放状态标签，最小高 44。
export function MobileCriteriaRow({
  index,
  title,
  description,
  state = 'default',
  variant = 'block',
  trailing,
  first = false,
  style,
  testID,
}: {
  index: number;
  title: string;
  description?: string;
  state?: MobileCriteriaRowState;
  variant?: 'block' | 'inline';
  trailing?: ReactNode;
  first?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const tone =
    state === 'current' ? 'primary' : state === 'completed' ? 'success' : 'foreground';
  const number = String(index).padStart(2, '0');

  if (variant === 'inline') {
    return (
      <View
        style={[
          styles.inline,
          state === 'current' && styles.current,
          state === 'completed' && styles.completed,
          state !== 'default' && styles.inlineTinted,
          style,
        ]}
        testID={testID}
      >
        <View style={styles.inlineTitle}>
          <MobileText
            role="number"
            size="base"
            style={textStyles.inlineIndex}
            tone={state === 'default' ? 'muted' : tone}
          >
            {number}
          </MobileText>
          <MobileText numberOfLines={2} size="base" style={[textStyles.title, styles.shrink]} tone={tone}>
            {title}
          </MobileText>
        </View>
        {trailing}
      </View>
    );
  }

  return (
    <View
      style={[
        styles.row,
        first && state === 'default' && styles.first,
        state === 'current' && styles.current,
        state === 'completed' && styles.completed,
        style,
      ]}
      testID={testID}
    >
      <MobileText
        role="number"
        size="lg"
        style={textStyles.index}
        tone={state === 'default' ? 'primary' : tone}
      >
        {number}
      </MobileText>
      <View style={styles.body}>
        <MobileText numberOfLines={2} size="sm" style={textStyles.title} tone={tone}>
          {title}
        </MobileText>
        {description ? (
          <MobileText size="xs" tone="muted">
            {description}
          </MobileText>
        ) : null}
      </View>
      {trailing}
    </View>
  );
}

const styles = {
  row: {
    alignItems: 'flex-start',
    borderColor: 'transparent',
    borderTopColor: tokens.mobile.border,
    borderWidth: 1,
    flexDirection: 'row',
    gap: tokens.mobileSpace.md,
    paddingHorizontal: tokens.mobileSpace.md,
    paddingVertical: tokens.mobileSpace.md,
  },
  first: { borderTopColor: 'transparent' },
  current: {
    backgroundColor: tokens.mobile.primaryTint,
    borderColor: tokens.mobile.primary,
    borderRadius: tokens.mobileRadius.control,
  },
  completed: {
    backgroundColor: tokens.mobile.successTint,
    borderColor: tokens.mobile.success,
    borderRadius: tokens.mobileRadius.control,
  },
  body: { flex: 1, gap: 3, minWidth: 0 },
  inline: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    justifyContent: 'space-between',
    minHeight: 44,
  },
  inlineTinted: { borderWidth: 1, paddingHorizontal: tokens.mobileSpace.md },
  inlineTitle: {
    alignItems: 'baseline',
    columnGap: tokens.mobileSpace.sm,
    flex: 1,
    flexDirection: 'row',
    minWidth: 0,
  },
  shrink: { flexShrink: 1 },
} satisfies Record<string, ViewStyle>;

const textStyles = {
  index: {
    fontFamily: tokens.mobileFont.display.regular,
    lineHeight: 22,
    minWidth: 20,
  },
  inlineIndex: { fontVariant: ['tabular-nums'] },
  title: {
    fontFamily: tokens.font.sans.semibold,
    fontWeight: '600',
  },
} satisfies Record<string, TextStyle>;
