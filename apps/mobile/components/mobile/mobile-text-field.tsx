import { useState } from 'react';
import type { ReactNode } from 'react';
import { TextInput, View } from 'react-native';
import type { StyleProp, TextInputProps, TextStyle, ViewStyle } from 'react-native';
import { MobileText } from './manager-ui';
import tokens from '../../mobile-tokens.json';

export function MobileTextInput({
  error,
  previewState,
  editable = true,
  value,
  onFocus,
  onBlur,
  style,
  leadingIcon,
  ...props
}: Omit<TextInputProps, 'style'> & {
  error?: string;
  previewState?: 'default' | 'focused' | 'error' | 'disabled';
  value: string;
  style?: StyleProp<TextStyle>;
  /** 输入框左侧的装饰图标，读屏不播报 */
  leadingIcon?: ReactNode;
}) {
  const [focused, setFocused] = useState(false);
  const disabled = !editable || previewState === 'disabled';
  const isError = Boolean(error) || previewState === 'error';
  const isFocused = focused || previewState === 'focused';
  const borderStyles = [
    styles.input,
    disabled && styles.disabled,
    isError && styles.error,
    isFocused && styles.focused,
  ];
  const handlers = {
    onBlur: (event: Parameters<NonNullable<TextInputProps['onBlur']>>[0]) => {
      setFocused(false);
      onBlur?.(event);
    },
    onFocus: (event: Parameters<NonNullable<TextInputProps['onFocus']>>[0]) => {
      setFocused(true);
      onFocus?.(event);
    },
  };
  // 有图标时外框画在行容器上，图标和输入框并排，不用绝对定位叠在输入框上
  // （Android 上叠在 TextInput 上的 SVG 可能被输入框盖住）。
  const field = leadingIcon ? (
    <View style={[borderStyles, styles.row]}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={styles.icon}
      >
        {leadingIcon}
      </View>
      <TextInput
        {...props}
        {...handlers}
        value={value}
        editable={!disabled}
        placeholderTextColor={tokens.mobile.disabledForeground}
        style={[styles.text, disabled && styles.disabledText, styles.rowInput, style]}
      />
    </View>
  ) : (
    <TextInput
      {...props}
      {...handlers}
      value={value}
      editable={!disabled}
      placeholderTextColor={tokens.mobile.disabledForeground}
      style={[borderStyles, styles.text, disabled && styles.disabledText, style]}
    />
  );
  return (
    <>
      {field}
      {error ? (
        <MobileText accessibilityLiveRegion="polite" size="xs" tone="danger">
          {error}
        </MobileText>
      ) : null}
    </>
  );
}

const styles = {
  input: {
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.input,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    height: 48,
    paddingHorizontal: tokens.mobileSpace.md,
    paddingVertical: tokens.mobileSpace.xs,
  },
  text: {
    color: tokens.mobile.foreground,
    fontFamily: tokens.font.sans.regular,
    fontSize: 14,
  },
  disabled: {
    backgroundColor: tokens.mobile.disabledBackground,
  },
  disabledText: { color: tokens.mobile.disabledForeground },
  error: { borderColor: tokens.mobile.danger },
  focused: { borderColor: tokens.mobile.primary, borderWidth: 2 },
  // 图标 18，图标与文字间 8
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    paddingVertical: 0,
  },
  icon: { alignItems: 'center', height: 18, justifyContent: 'center', width: 18 },
  rowInput: { flex: 1, height: '100%', paddingVertical: 0 },
} satisfies Record<string, ViewStyle | TextStyle>;
