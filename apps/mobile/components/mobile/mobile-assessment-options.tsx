import { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import tokens from '../../mobile-tokens.json';
import { MobileText } from './manager-ui';

export type MobileAssessmentValue = 'pass' | 'fail';

export type MobileAssessmentOption = {
  value: MobileAssessmentValue;
  label: string;
  accessibilityLabel?: string;
  testID?: string;
};

// 自评选项：Figma 拍照自评 694:85（未选 / 合格 / 不合格 / 禁用）与当前任务帧 697:2。
// 44 高、圆角 10、#D9D9D9 描边白底、14/600；合格选中为成功浅底＋成功描边，
// 不合格选中为危险浅底＋危险描边；禁用为 #F5F5F5 底＋#F0F0F0 边＋#8C8C8C 字。
// 宽度按 mobile-design.md「按标签自然宽度显示」，不拉伸占满整行。
export function MobileAssessmentOptions({
  options,
  value,
  disabled = false,
  onChange,
  previewFocused,
  style,
}: {
  options: readonly MobileAssessmentOption[];
  value: MobileAssessmentValue | null;
  disabled?: boolean;
  onChange: (value: MobileAssessmentValue) => void;
  previewFocused?: MobileAssessmentValue;
  style?: StyleProp<ViewStyle>;
}) {
  const [focused, setFocused] = useState<MobileAssessmentValue | null>(null);
  return (
    <View style={[styles.row, style]}>
      {options.map((option) => {
        const selected = value === option.value;
        const showFocus =
          !disabled && (focused === option.value || previewFocused === option.value);
        return (
          <Pressable
            key={option.value}
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            accessibilityRole="button"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onBlur={() => setFocused(null)}
            onFocus={() => setFocused(option.value)}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.option,
              pressed && !selected && styles.pressed,
              selected &&
                (option.value === 'pass' ? styles.passSelected : styles.failSelected),
              disabled && styles.disabled,
              showFocus && styles.focused,
            ]}
            testID={option.testID}
          >
            <MobileText
              role="fixed"
              size="base"
              style={textStyles.label}
              tone={
                disabled
                  ? 'disabled'
                  : selected
                    ? option.value === 'pass'
                      ? 'success'
                      : 'danger'
                    : 'foreground'
              }
            >
              {option.label}
            </MobileText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = {
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.mobileSpace.sm },
  option: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.input,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: tokens.mobileSpace.xxl,
  },
  pressed: { backgroundColor: tokens.mobile.pressedBackground },
  passSelected: {
    backgroundColor: tokens.mobile.successTint,
    borderColor: tokens.mobile.success,
  },
  failSelected: {
    backgroundColor: tokens.mobile.dangerTint,
    borderColor: tokens.mobile.danger,
  },
  disabled: {
    backgroundColor: tokens.mobile.disabledBackground,
    borderColor: tokens.mobile.border,
  },
  focused: {
    borderColor: tokens.mobile.primary,
    borderWidth: 2,
    boxShadow: tokens.mobileShadow.focus,
  },
} satisfies Record<string, ViewStyle>;

const textStyles = {
  label: {
    fontFamily: tokens.font.sans.semibold,
    fontWeight: '600',
  },
} satisfies Record<string, TextStyle>;
