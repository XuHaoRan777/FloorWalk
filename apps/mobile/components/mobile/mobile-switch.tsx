import { useState } from 'react';
import { Pressable, View } from 'react-native';
import tokens from '../../mobile-tokens.json';

type MobileSwitchPreviewState =
  | 'off'
  | 'on'
  | 'disabled-off'
  | 'disabled-on'
  | 'focused';

export function MobileSwitch({
  label,
  value,
  onChange,
  disabled = false,
  previewState,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  previewState?: MobileSwitchPreviewState;
}) {
  const [focused, setFocused] = useState(false);
  const checked = previewState
    ? previewState === 'on' || previewState === 'disabled-on'
    : value;
  const isDisabled =
    disabled || previewState === 'disabled-off' || previewState === 'disabled-on';
  const showFocus = focused || previewState === 'focused';

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="switch"
      accessibilityState={{ checked, disabled: isDisabled }}
      disabled={isDisabled}
      focusable={!isDisabled}
      onBlur={() => setFocused(false)}
      onFocus={() => setFocused(true)}
      onPress={() => onChange(!value)}
      style={{
        alignItems: 'center',
        height: 48,
        justifyContent: 'center',
        width: 60,
      }}
    >
      <View
        style={{
          backgroundColor: checked ? tokens.mobile.primary : tokens.mobile.disabledForeground,
          borderRadius: 16,
          height: 32,
          position: 'relative',
          width: 52,
        }}
      >
        {showFocus ? (
          <View
            pointerEvents="none"
            style={{
              borderColor: tokens.mobile.primary,
              borderRadius: 20,
              borderWidth: 2,
              bottom: -4,
              left: -4,
              position: 'absolute',
              right: -4,
              top: -4,
            }}
          />
        ) : null}
        <View
          style={{
            backgroundColor: tokens.mobile.surface,
            borderRadius: 12,
            height: 24,
            left: checked ? 24 : 4,
            position: 'absolute',
            top: 4,
            width: 24,
          }}
        />
      </View>
    </Pressable>
  );
}
