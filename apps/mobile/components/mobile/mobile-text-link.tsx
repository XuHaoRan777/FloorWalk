import { useState, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import type { PressableProps, StyleProp, TextStyle, ViewStyle } from 'react-native';
import tokens from '../../mobile-tokens.json';

type LinkPreviewState = 'default' | 'pressed' | 'focused' | 'disabled';

export function MobileTextLink({
  children,
  contained = false,
  showArrow = false,
  previewState = 'default',
  accessibilityRole = 'link',
  accessibilityLabel,
  disabled = false,
  onFocus,
  onBlur,
  style,
  ...props
}: Omit<PressableProps, 'children' | 'style'> & {
  children: ReactNode;
  contained?: boolean;
  showArrow?: boolean;
  previewState?: LinkPreviewState;
  style?: StyleProp<ViewStyle>;
}) {
  const [focused, setFocused] = useState(false);
  const isDisabled = disabled || previewState === 'disabled';
  const accessibleLabel =
    accessibilityLabel ??
    ((contained || showArrow) && typeof children === 'string'
      ? children
      : undefined);

  return (
    <Pressable
      {...props}
      accessibilityLabel={accessibleLabel}
      accessibilityRole={accessibilityRole}
      disabled={isDisabled}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      style={({ pressed }) => {
        const state =
          isDisabled
            ? 'disabled'
            : previewState !== 'default'
              ? previewState
              : pressed
                ? 'pressed'
                : focused
                  ? 'focused'
                  : 'default';
        return [
          contained ? styles.contained : styles.inline,
          state === 'pressed' && styles.pressed,
          state === 'focused' && styles.focused,
          state === 'disabled' && styles.disabled,
          style,
        ];
      }}
    >
      {({ pressed }) => {
        const state =
          isDisabled
            ? 'disabled'
            : previewState !== 'default'
              ? previewState
              : pressed
                ? 'pressed'
                : focused
                  ? 'focused'
                  : 'default';
        const color =
          state === 'disabled'
            ? tokens.mobile.disabledForeground
            : state === 'pressed'
              ? tokens.mobile.primaryPressed
              : tokens.mobile.primaryText;

        return (
          <View style={contained ? styles.content : styles.inlineContent}>
            <Text style={[styles.label, { color }]}>{children}</Text>
            {showArrow ? (
              <ArrowRight
                color={color}
                size={18}
                strokeWidth={1.75}
              />
            ) : null}
          </View>
        );
      }}
    </Pressable>
  );
}

const styles = {
  contained: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    flexDirection: 'row',
    height: 44,
    justifyContent: 'space-between',
    minWidth: 44,
    paddingHorizontal: tokens.mobileSpace.md,
    width: 324,
  },
  inline: {
    alignItems: 'center',
    borderColor: 'transparent',
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 2,
    flexDirection: 'row',
    justifyContent: 'flex-start',
    minHeight: 44,
  },
  pressed: { backgroundColor: tokens.mobile.primarySoft },
  focused: {
    backgroundColor: tokens.mobile.primarySoft,
    borderColor: tokens.mobile.primary,
    borderWidth: 2,
  },
  disabled: {
    backgroundColor: tokens.mobile.disabledBackground,
    borderColor: tokens.mobile.border,
  },
  content: { alignItems: 'center', flexDirection: 'row', gap: tokens.mobileSpace.sm },
  inlineContent: { alignItems: 'center', flexDirection: 'row', minHeight: 40 },
  label: {
    fontFamily: tokens.font.sans.semibold,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
  },
} satisfies Record<string, ViewStyle | TextStyle>;
