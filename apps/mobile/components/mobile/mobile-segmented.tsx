import { Pressable, View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { MobileText } from './manager-ui';
import tokens from '../../mobile-tokens.json';

export type MobileSegment<T extends string> = {
  value: T;
  label: string;
  count?: number;
  disabled?: boolean;
};

// 分段切换：Figma 178:276（FW-053 plan 组件表 #12：2 段、3 段；选中、未选中、禁用）。
// 浅灰轨道内边距 4、圆角 10；段等分、最小高 44，未选中次级字 14/500，选中白底主色字 14/600 加浅描边；
// 禁用灰字不响应；计数用等宽数字跟在段名后。按下只换底色，不移动布局。
// 段沿用 button 角色加 selected 状态（同看板现有「本周/本月」选择钮），不改调用方的可访问角色与名称。
export function MobileSegmented<T extends string>({
  segments,
  value,
  onChange,
  accessibilityLabel,
  style,
  testID,
}: {
  segments: MobileSegment<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  return (
    <View
      accessibilityLabel={accessibilityLabel}
      style={[styles.track, style]}
      testID={testID}
    >
      {segments.map((segment) => {
        const selected = segment.value === value;
        const disabled = segment.disabled === true;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            key={segment.value}
            onPress={() => onChange(segment.value)}
            style={({ pressed }) => [
              styles.segment,
              selected && styles.selected,
              pressed && !selected && styles.pressed,
            ]}
          >
            <MobileText
              numberOfLines={1}
              role="fixed"
              size="base"
              style={[textStyles.label, selected && textStyles.selectedLabel]}
              tone={disabled ? 'disabled' : selected ? 'primary' : 'muted'}
            >
              {segment.label}
            </MobileText>
            {segment.count !== undefined ? (
              <MobileText
                role="number"
                size="sm"
                tone={disabled ? 'disabled' : selected ? 'primary' : 'muted'}
              >
                {segment.count}
              </MobileText>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = {
  track: {
    backgroundColor: tokens.mobile.disabledBackground,
    borderRadius: tokens.mobileRadius.control,
    flexDirection: 'row',
    gap: tokens.mobileSpace.xs,
    padding: tokens.mobileSpace.xs,
  },
  segment: {
    alignItems: 'center',
    borderColor: 'transparent',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    gap: tokens.mobileSpace.xs,
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 0,
    paddingHorizontal: tokens.mobileSpace.md,
  },
  selected: {
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
  },
  pressed: { backgroundColor: tokens.mobile.pressedBackground },
} satisfies Record<string, ViewStyle>;

const textStyles = {
  label: { flexShrink: 1, fontWeight: '500' },
  selectedLabel: { fontFamily: tokens.font.sans.semibold, fontWeight: '600' },
} satisfies Record<string, TextStyle>;
