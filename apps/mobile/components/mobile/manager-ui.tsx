import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import tokens from '../../mobile-tokens.json';

export type MobileTextRole = 'body' | 'fixed' | 'title' | 'number';
export type MobileTextSize = keyof typeof tokens.mobileType;
export type MobileTextTone =
  | 'foreground'
  | 'muted'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'change'
  | 'disabled';

export const toneColors: Record<MobileTextTone, string> = {
  foreground: tokens.mobile.foreground,
  muted: tokens.mobile.mutedForeground,
  primary: tokens.mobile.primaryText,
  success: tokens.mobile.successText,
  warning: tokens.mobile.warningText,
  danger: tokens.mobile.dangerText,
  change: tokens.mobile.changeText,
  disabled: tokens.mobile.disabledForeground,
};

export function MobileText({
  children,
  role = 'body',
  size = 'base',
  tone = 'foreground',
  style,
  ...props
}: {
  children: ReactNode;
  role?: MobileTextRole;
  size?: MobileTextSize;
  tone?: MobileTextTone;
  style?: StyleProp<TextStyle>;
} & Omit<
  React.ComponentProps<typeof Text>,
  'children' | 'style' | 'role'
>) {
  return (
    <Text
      {...props}
      style={[
        {
          color: toneColors[tone],
          fontFamily:
            role === 'title'
              ? tokens.mobileFont.display.medium
              : role === 'number' &&
                  ['xl', '2xl', 'display'].includes(size)
                ? tokens.mobileFont.display.regular
                : undefined,
          fontWeight: role === 'title' ? '500' : undefined,
          fontSize: tokens.mobileType[size],
          lineHeight: Math.round(
            tokens.mobileType[size] * (role === 'title' ? 1.25 : 1.5),
          ),
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function MobileButton({
  children,
  variant = 'primary',
  disabled = false,
  loading = false,
  onPress,
  style,
  testID,
  accessibilityHint,
  previewPressed = false,
}: {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityHint?: string;
  previewPressed?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const unavailable = disabled && !loading;
  const backgroundColor = unavailable
    ? tokens.mobile.disabledBackground
    : variant === 'secondary'
      ? tokens.mobile.surface
      : variant === 'danger'
        ? tokens.mobile.danger
        : tokens.mobile.primary;
  const foregroundColor = unavailable
    ? tokens.mobile.disabledForeground
    : variant === 'secondary'
      ? tokens.mobile.foreground
      : tokens.mobile.surface;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      testID={testID}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor:
            (pressed || previewPressed) && variant === 'primary'
              ? tokens.mobile.primaryPressed
              : (pressed || previewPressed) && variant === 'secondary'
                ? tokens.mobile.primary
                : (pressed || previewPressed) && variant === 'danger'
                  ? tokens.mobile.danger
                : backgroundColor,
          borderColor:
            variant === 'secondary' || unavailable
              ? tokens.mobile.border
              : backgroundColor,
          borderWidth: variant === 'secondary' || unavailable ? 1 : 0,
        },
        style,
        focused &&
          !unavailable && {
            borderColor: tokens.mobile.primary,
            borderWidth: 2,
          },
      ]}
    >
      {({ pressed }) => {
        const labelColor =
          !unavailable &&
          variant === 'secondary' &&
          (pressed || previewPressed)
            ? tokens.mobile.surface
            : foregroundColor;
        return (
          <>
            {loading ? (
              <ActivityIndicator
                accessibilityLabel="正在处理"
                color={labelColor}
                size={16}
              />
            ) : null}
            <MobileText
              role="fixed"
              size="sm"
              tone={unavailable ? 'disabled' : 'foreground'}
              style={{
                color: labelColor,
                fontFamily:
                  variant === 'primary'
                    ? tokens.mobileFont.display.medium
                    : tokens.font.sans.medium,
                fontSize: 14,
                fontWeight: '500',
                lineHeight: 21,
              }}
            >
              {children}
            </MobileText>
          </>
        );
      }}
    </Pressable>
  );
}

const styles = {
  button: {
    alignItems: 'center',
    borderRadius: tokens.mobileRadius.control,
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    justifyContent: 'center',
    height: 44,
    minHeight: 44,
    minWidth: 152,
    paddingHorizontal: tokens.mobileSpace.lg,
  },
} satisfies Record<string, ViewStyle | TextStyle>;
