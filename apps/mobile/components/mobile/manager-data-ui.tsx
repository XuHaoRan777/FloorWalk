import { useState, type ReactNode } from 'react';
import { TextInput, View } from 'react-native';
import type { StyleProp, TextInputProps, TextStyle, ViewStyle } from 'react-native';
import { MobileText } from './manager-ui';
import tokens from '../../mobile-tokens.json';

export function MobileTextField({
  label,
  value,
  onChangeText,
  placeholder,
  editable = true,
  multiline = false,
  style,
  ...props
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  editable?: boolean;
  multiline?: boolean;
  style?: StyleProp<ViewStyle>;
} & Omit<
  TextInputProps,
  'value' | 'onChangeText' | 'placeholder' | 'editable' | 'multiline' | 'style'
>) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.textField, style]}>
      <MobileText role="fixed" size="sm">
        {label}
      </MobileText>
      <TextInput
        {...props}
        accessibilityLabel={label}
        editable={editable}
        multiline={multiline}
        onBlur={() => setFocused(false)}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        placeholder={placeholder}
        placeholderTextColor={tokens.mobile.disabledForeground}
        style={[
          styles.textInput,
          multiline && styles.multilineInput,
          !editable && styles.disabledInput,
          focused && styles.focusedInput,
        ]}
        value={value}
      />
    </View>
  );
}

export function MobileSurfaceCard({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = {
  textField: { gap: tokens.mobileSpace.xs },
  textInput: {
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.input,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    color: tokens.mobile.foreground,
    fontSize: tokens.mobileType.base,
    minHeight: 48,
    paddingHorizontal: tokens.mobileSpace.sm,
    paddingVertical: tokens.mobileSpace.xs,
  },
  multilineInput: {
    minHeight: 88,
    paddingVertical: tokens.mobileSpace.sm,
    textAlignVertical: 'top',
  },
  disabledInput: {
    backgroundColor: tokens.mobile.disabledBackground,
    borderColor: tokens.mobile.border,
    color: tokens.mobile.disabledForeground,
  },
  focusedInput: { borderColor: tokens.mobile.primary, borderWidth: 2 },
  card: {
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    boxShadow: tokens.mobileShadow.card,
    gap: tokens.mobileSpace.md,
    padding: tokens.mobileSpace.lg,
  },
} satisfies Record<string, ViewStyle | TextStyle>;
