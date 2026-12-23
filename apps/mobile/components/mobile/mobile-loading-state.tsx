import { ActivityIndicator, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { MobileText } from './manager-ui';
import tokens from '../../mobile-tokens.json';

// 稿「加载状态」253:14 两变体：局部加载（圆环 16 + 14/400 说明）与列表骨架（三行灰块）。
const skeletonRows = [
  { title: 108, desc: 88 },
  { title: 124, desc: 143 },
  { title: 90, desc: 106 },
];

export function MobileLoadingState({
  variant = 'inline',
  label = '正在加载门店任务',
  style,
}: {
  variant?: 'inline' | 'skeleton';
  label?: string;
  style?: StyleProp<ViewStyle>;
}) {
  if (variant === 'inline') {
    return (
      <View style={[styles.inline, style]}>
        <ActivityIndicator size="small" color={tokens.mobile.primary} />
        <MobileText size="base" tone="muted">
          {label}
        </MobileText>
      </View>
    );
  }
  return (
    <View style={[styles.skeleton, style]}>
      {skeletonRows.map((row, index) => (
        <View key={row.title} style={[styles.skeletonRow, index > 0 && styles.skeletonDivider]}>
          <View style={styles.timeCol}>
            <View style={[styles.block, { width: 36, height: 10, borderRadius: 4, backgroundColor: tokens.mobile.border }]} />
          </View>
          <View style={styles.midCol}>
            <View style={[styles.block, { width: row.title, height: 12, borderRadius: 4, backgroundColor: tokens.mobile.disabled }]} />
            <View style={[styles.block, { width: row.desc, height: 8, borderRadius: 3, backgroundColor: tokens.mobile.border }]} />
          </View>
          <View style={[styles.block, { width: 50, height: 20, borderRadius: 6, backgroundColor: tokens.mobile.border }]} />
        </View>
      ))}
    </View>
  );
}

const styles = {
  inline: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    minHeight: 44,
    paddingHorizontal: tokens.mobileSpace.sm,
  },
  skeleton: { backgroundColor: tokens.mobile.surface },
  skeletonRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    minHeight: 60,
    paddingVertical: tokens.mobileSpace.sm,
  },
  skeletonDivider: {
    borderTopColor: tokens.mobile.border,
    borderTopWidth: 1,
  },
  timeCol: { width: 54 },
  midCol: { flex: 1, gap: 6, minWidth: 0 },
  block: {},
} satisfies Record<string, ViewStyle>;
