import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import tokens from '../../../mobile-tokens.json';
import { MobileText } from '../manager-ui';

// 列表卡片底部的行操作：主色文字按钮，字号、字重、触控区与 ConfirmAction 的入口链接一致
// （14/500、最小 44×44、按下主色浅底），危险类操作仍用 ConfirmAction（裁决 #6）。
// tone="danger" 只给没有确认步骤的移除类入口（危险色文字、按下危险浅底），不替代 ConfirmAction。
export function AdminCardAction({
  children,
  onPress,
  disabled = false,
  tone = 'primary',
}: {
  children: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: 'primary' | 'danger';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        pressed &&
          !disabled &&
          (tone === 'danger' ? styles.pressedDanger : styles.pressed),
      ]}
    >
      <MobileText
        role="fixed"
        size="base"
        style={textStyles.label}
        tone={disabled ? 'disabled' : tone}
      >
        {children}
      </MobileText>
    </Pressable>
  );
}

// 卡片底部操作区：顶分隔线，普通操作一行，危险操作（原位确认）另起一行放最后。
export function AdminCardActions({
  children,
  danger,
}: {
  children: ReactNode;
  danger?: ReactNode;
}) {
  return (
    <View style={styles.footer}>
      <View style={styles.row}>{children}</View>
      {danger}
    </View>
  );
}

const styles = {
  action: {
    alignItems: 'center',
    borderRadius: tokens.mobileRadius.control,
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: tokens.mobileSpace.xs,
  },
  pressed: { backgroundColor: tokens.mobile.primarySoft },
  pressedDanger: { backgroundColor: tokens.mobile.dangerTint },
  footer: {
    borderTopColor: tokens.mobile.border,
    borderTopWidth: 1,
    gap: tokens.mobileSpace.xs,
    marginTop: tokens.mobileSpace.xs,
    paddingTop: tokens.mobileSpace.xs,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.mobileSpace.md,
  },
} satisfies Record<string, ViewStyle>;

const textStyles = {
  label: { fontFamily: tokens.font.sans.medium, fontWeight: '500' },
} satisfies Record<string, TextStyle>;
