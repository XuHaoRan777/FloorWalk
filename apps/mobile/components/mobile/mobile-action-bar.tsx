import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import tokens from '../../mobile-tokens.json';
import { MobileButton, MobileText } from './manager-ui';

type ActionBarAction = {
  label: string;
  onPress: () => void;
  testID?: string;
};

// 底部操作栏：Figma 230:2（实例 230:315），来源 b.css `.action-footer`。
// 上下 12、左右 16、顶分隔线白底；可选说明行 11 次级字、两端对齐、与按钮间距 8；
// 主操作通栏 44 高；有次操作时两键等分。safeArea 打开时按系统手势区补底部内边距，
// previewSafeArea 只给对照页画 22 高的手势条示意。
export function MobileActionBar({
  primary,
  secondary,
  meta,
  metaTrailing,
  loading = false,
  disabled = false,
  safeArea = false,
  previewSafeArea = false,
  style,
}: {
  primary: ActionBarAction;
  secondary?: ActionBarAction;
  meta?: string;
  metaTrailing?: string;
  loading?: boolean;
  disabled?: boolean;
  safeArea?: boolean;
  previewSafeArea?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        safeArea && { paddingBottom: tokens.mobileSpace.md + insets.bottom },
        style,
      ]}
    >
      {meta || metaTrailing ? (
        <View style={styles.meta}>
          <MobileText numberOfLines={1} role="fixed" size="xs" style={styles.metaText} tone="muted">
            {meta ?? ''}
          </MobileText>
          {metaTrailing ? (
            <MobileText role="fixed" size="xs" tone="muted">
              {metaTrailing}
            </MobileText>
          ) : null}
        </View>
      ) : null}
      <View style={styles.actions}>
        {secondary ? (
          <MobileButton
            disabled={disabled || loading}
            onPress={secondary.onPress}
            style={styles.action}
            testID={secondary.testID}
            variant="secondary"
          >
            {secondary.label}
          </MobileButton>
        ) : null}
        <MobileButton
          disabled={disabled}
          loading={loading}
          onPress={primary.onPress}
          style={styles.action}
          testID={primary.testID}
        >
          {primary.label}
        </MobileButton>
      </View>
      {previewSafeArea ? (
        <View style={styles.safeArea}>
          <View style={styles.safeAreaHandle} />
        </View>
      ) : null}
    </View>
  );
}

const styles = {
  bar: {
    backgroundColor: tokens.mobile.surface,
    borderTopColor: tokens.mobile.border,
    borderTopWidth: 1,
    paddingHorizontal: tokens.mobileSpace.lg,
    paddingVertical: tokens.mobileSpace.md,
  },
  meta: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    justifyContent: 'space-between',
    marginBottom: tokens.mobileSpace.sm,
  },
  metaText: { flexShrink: 1 },
  actions: { flexDirection: 'row', gap: tokens.mobileSpace.sm },
  action: { flex: 1, minWidth: 0 },
  safeArea: {
    alignItems: 'center',
    height: 22,
    justifyContent: 'center',
    marginBottom: -tokens.mobileSpace.md,
    marginTop: tokens.mobileSpace.sm,
  },
  safeAreaHandle: {
    backgroundColor: tokens.mobile.foreground,
    borderRadius: tokens.mobileRadius.pill,
    height: 4,
    width: 108,
  },
} satisfies Record<string, ViewStyle>;
