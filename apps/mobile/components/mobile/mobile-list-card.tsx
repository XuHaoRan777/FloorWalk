import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { MobileText, type MobileTextTone } from './manager-ui';
import tokens from '../../mobile-tokens.json';

export type MobileListCardState = 'default' | 'selected' | 'error';

// 列表卡片：Figma 组件 178:165（默认、选中、按下、加载占位、错误提示）与巡检记录帧 661:3544 的记录卡。
// 白底、1 px 浅分隔描边、圆角 10、内边距 12；标题 16/600 系统字体，右侧放状态标签；
// 选中为主色浅底与主色标题，错误为危险浅底与危险色标题，按下用 pressedBackground，不移动布局。
const stateStyles: Record<
  MobileListCardState,
  { card: ViewStyle; tone: MobileTextTone }
> = {
  default: { card: {}, tone: 'foreground' },
  selected: {
    card: {
      backgroundColor: tokens.mobile.primarySoft,
      borderColor: tokens.mobile.primary,
    },
    tone: 'primary',
  },
  error: {
    card: {
      backgroundColor: tokens.mobile.dangerBackground,
      borderColor: tokens.mobile.danger,
    },
    tone: 'danger',
  },
};

export function MobileListCard({
  title,
  subtitle,
  trailing,
  children,
  state = 'default',
  loading = false,
  onPress,
  previewPressed = false,
  accessibilityLabel,
  testID,
  style,
}: {
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
  children?: ReactNode;
  state?: MobileListCardState;
  loading?: boolean;
  onPress?: () => void;
  previewPressed?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const variant = stateStyles[state];
  const body = loading ? (
    <View accessibilityLabel={`正在加载${title}`} style={styles.placeholder}>
      <View style={[styles.block, { width: 132, height: 14 }]} />
      <View
        style={[styles.block, styles.blockLight, { width: 196, height: 10 }]}
      />
      <View
        style={[styles.block, styles.blockLight, { width: 148, height: 10 }]}
      />
    </View>
  ) : (
    <>
      <View style={styles.heading}>
        <View style={styles.headingText}>
          <MobileText
            numberOfLines={2}
            size="lg"
            style={styles.title}
            tone={variant.tone}
          >
            {title}
          </MobileText>
          {subtitle ? (
            <MobileText numberOfLines={1} size="xs" tone="muted">
              {subtitle}
            </MobileText>
          ) : null}
        </View>
        {trailing}
      </View>
      {children}
    </>
  );
  const cardStyle = [styles.card, variant.card, style];
  if (!onPress) {
    return (
      <View
        accessibilityLabel={accessibilityLabel}
        style={cardStyle}
        testID={testID}
      >
        {body}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ busy: loading, selected: state === 'selected' }}
      onPress={onPress}
      style={({ pressed }) => [
        cardStyle,
        (pressed || previewPressed) && state === 'default' && styles.pressed,
      ]}
      testID={testID}
    >
      {body}
    </Pressable>
  );
}

const styles = {
  card: {
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    gap: tokens.mobileSpace.sm,
    minHeight: 44,
    padding: tokens.mobileSpace.md,
  },
  pressed: { backgroundColor: tokens.mobile.pressedBackground },
  heading: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    justifyContent: 'space-between',
  },
  headingText: {
    flex: 1,
    gap: tokens.mobileSpace.xs,
    minWidth: 0,
    paddingTop: 2,
  },
  title: { fontWeight: '600' },
  placeholder: { gap: tokens.mobileSpace.sm, paddingVertical: 2 },
  block: {
    backgroundColor: tokens.mobile.disabled,
    borderRadius: 4,
    opacity: 0.6,
  },
  blockLight: { backgroundColor: tokens.mobile.border, opacity: 1 },
} satisfies Record<string, ViewStyle | TextStyle>;
