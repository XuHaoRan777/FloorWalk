import { Pressable, Text, View } from 'react-native';
import tokens from '../../mobile-tokens.json';

type MobileCheckboxPreviewState = 'unchecked' | 'checked' | 'indeterminate' | 'disabled';

export function MobileCheckbox({
  label,
  value,
  onChange,
  indeterminate = false,
  disabled = false,
  previewState,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  indeterminate?: boolean;
  disabled?: boolean;
  previewState?: MobileCheckboxPreviewState;
}) {
  const checked = previewState
    ? previewState === 'checked' || previewState === 'indeterminate'
    : value;
  const isIndeterminate = previewState
    ? previewState === 'indeterminate'
    : indeterminate;
  const isDisabled = disabled || previewState === 'disabled';
  const selected = checked || isIndeterminate;

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected, disabled: isDisabled }}
      accessibilityValue={{
        text: isIndeterminate ? '部分选中' : checked ? '已选' : '未选',
      }}
      disabled={isDisabled}
      onPress={() => onChange(isIndeterminate ? true : !value)}
      style={{
        alignItems: 'center',
        alignSelf: 'flex-start',
        borderRadius: 4,
        flexDirection: 'row',
        gap: 4,
        height: 44,
        minWidth: 112,
        paddingHorizontal: 12,
      }}
    >
      <View
        style={{
          alignItems: 'center',
          backgroundColor: selected
            ? tokens.mobile.primary
            : isDisabled
              ? tokens.mobile.disabled
              : tokens.mobile.surface,
          borderColor: selected ? tokens.mobile.primary : tokens.mobile.disabledForeground,
          borderRadius: 4,
          borderWidth: 1,
          height: 20,
          justifyContent: 'center',
          width: 20,
        }}
      >
        {isIndeterminate || checked ? (
          <Text
            style={{
              color: tokens.mobile.surface,
              fontSize: isIndeterminate ? 14 : 13,
              fontWeight: '700',
              lineHeight: 18,
              textAlign: 'center',
            }}
          >
            {isIndeterminate ? '−' : '✓'}
          </Text>
        ) : null}
      </View>
      <Text
        numberOfLines={1}
        style={{
          color: isDisabled ? tokens.mobile.disabledForeground : tokens.mobile.foreground,
          flexShrink: 1,
          fontSize: 14,
          lineHeight: 20,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
