import { Host, Picker } from '@expo/ui';
import { useState } from 'react';
import { Pressable, Text, View, type KeyboardTypeOptions } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import tokens from '../../../mobile-tokens.json';
import { classes, styles } from '../styles';
import { useTabColors } from '../use-tab-colors';
import { MobileTextInput } from '../mobile-text-field';
import { MobileSwitch } from '../mobile-switch';
export function AdminField({
  label,
  value,
  onChangeText,
  disabled = false,
  password = false,
  multiline = false,
  error,
  keyboardType = 'default',
  maxLength,
  visual = 'shared',
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  disabled?: boolean;
  password?: boolean;
  multiline?: boolean;
  error?: string;
  keyboardType?: KeyboardTypeOptions;
  maxLength?: number;
  visual?: 'shared' | 'route';
}) {
  const colors = useTabColors();
  const [focused, setFocused] = useState(false);
  // Keep the input bound to the current draft value so list edits stay in sync.
  return (
    <View style={{ gap: tokens.space.xs }}>
      <Text className={classes.muted} style={styles.label}>
        {label}
      </Text>
      <Host
        matchContents={{ vertical: true }}
        colorScheme="light"
        seedColor={colors.accent}
        style={{ width: '100%' }}
      >
        <MobileTextInput
          accessibilityLabel={label}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!disabled}
          error={error}
          keyboardType={keyboardType}
          maxLength={maxLength}
          multiline={multiline}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          secureTextEntry={password}
          cursorColor={visual === 'route' ? colors.primary : undefined}
          style={{
            width: '100%',
            height: multiline ? 112 : 48,
            borderWidth: visual === 'route' && focused ? 2 : 1,
            borderColor: error
              ? tokens.mobile.danger
              : visual === 'route'
                ? focused ? colors.primary : colors.mobileBorder
                : tokens.mobile.input,
            borderRadius: tokens.mobileRadius.control,
            backgroundColor: visual === 'route'
              ? disabled ? colors.mobileDisabledBackground : colors.mobileSurface
              : tokens.mobile.surface,
          }}
          value={value}
          onChangeText={onChangeText}
        />
      </Host>
    </View>
  );
}

export function AdminSelect({
  label,
  value,
  onChange,
  options,
  disabled = false,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
  error?: string;
}) {
  const colors = useTabColors();
  const selectedLabel = options.find((option) => option.value === value)?.label;
  const displayedLabel = error ?? selectedLabel ?? '请选择商家';

  return (
    <View style={{ gap: tokens.space.xs }}>
      <Text className={classes.muted} style={styles.label}>
        {label}
      </Text>
      <View style={{ height: 44, position: 'relative', width: '100%' }}>
        <View
          pointerEvents="none"
          style={{
            alignItems: 'center',
            backgroundColor: disabled ? tokens.mobile.disabledBackground : tokens.mobile.surface,
            borderColor: disabled ? tokens.mobile.border : tokens.mobile.input,
            borderRadius: 6,
            borderWidth: 1,
            flexDirection: 'row',
            height: 40,
            justifyContent: 'space-between',
            paddingHorizontal: 12,
            width: '100%',
          }}
        >
          <Text
            numberOfLines={1}
            style={{
              color: error
                ? tokens.mobile.dangerText
                : disabled
                  ? tokens.mobile.disabledForeground
                  : selectedLabel
                    ? tokens.mobile.mutedForeground
                    : tokens.mobile.disabledForeground,
              flexShrink: 1,
              fontSize: 14,
              lineHeight: 20,
            }}
          >
            {displayedLabel}
          </Text>
          <ChevronDown
            color={error ? tokens.mobile.dangerText : tokens.mobile.mutedForeground}
            size={16}
          />
        </View>
        <Host
          matchContents={{ vertical: true }}
          colorScheme="light"
          seedColor={colors.accent}
          style={{ height: 44, left: 0, opacity: 0.01, position: 'absolute', top: 0, width: '100%' }}
        >
          <Picker
            accessibilityLabel={label}
            enabled={!disabled}
            selectedValue={value}
            onValueChange={onChange}
          >
            <Picker.Item label="请选择商家" value="" />
            {options.map((option) => (
              <Picker.Item key={option.value} {...option} />
            ))}
          </Picker>
        </Host>
      </View>
    </View>
  );
}

export function AdminToggle({
  label,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View
      style={{
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        minHeight: 48,
      }}
    >
      <Pressable
        accessible={false}
        onPress={() => onChange(!value)}
        style={{ flex: 1, height: 48, justifyContent: 'center' }}
      >
        <Text accessible={false} className={classes.foreground} style={styles.label}>
          {label}
        </Text>
      </Pressable>
      <MobileSwitch label={label} value={value} onChange={onChange} disabled={disabled} />
    </View>
  );
}
