import { Pressable, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { MobileText } from './manager-ui';
import { MobileStatusTag, MobileStatus } from './mobile-status-tag';

import tokens from '../../mobile-tokens.json';

export function MobileTaskRow({
  time,
  title,
  description,
  status,
  statusLabel,
  showDivider = true,
  first = false,
  active = false,
  focused = false,
  onPress,
  onFocus,
  onBlur,
  testID,
  accessibilityLabel,
}: {
  time: string;
  title: string;
  description?: string;
  status: MobileStatus;
  statusLabel?: string;
  showDivider?: boolean;
  first?: boolean;
  active?: boolean;
  focused?: boolean;
  onPress: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  testID?: string;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      onFocus={onFocus}
      onBlur={onBlur}
      testID={testID}
      style={({ pressed }) => [
        styles.taskRow,
        showDivider && !first && styles.dividedTaskRow,
        !showDivider && styles.undividedTaskRow,
        active && styles.activeTaskRow,
        focused && styles.focusedTaskRow,
        pressed && { backgroundColor: tokens.mobile.primarySoft },
      ]}
    >
      <MobileText role="number" size="xs" tone="muted" style={styles.taskTime}>
        {time}
      </MobileText>
      <View style={styles.taskBody}>
        <MobileText size="sm" numberOfLines={2} style={styles.taskTitle}>
          {title}
        </MobileText>
        {description ? (
          <MobileText size="xs" tone="muted" numberOfLines={2} style={styles.taskCopy}>
            {description}
          </MobileText>
        ) : null}
      </View>
      <MobileStatusTag
        variant="plain"
        status={status}
        label={statusLabel}
        accessibilityLabel={statusLabel ? `状态：${statusLabel}` : undefined}
      />
    </Pressable>
  );
}

const styles = {
  // 稿「任务列表 / 三项」173:5 的行：60 高、上下内边距 8、三列 54 / 231 / 49、列间隙 8。
  taskRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    minHeight: 60,
    paddingVertical: tokens.mobileSpace.sm,
  },
  // 稿的分隔线画在第 2 行起的顶边，首行与末行外侧都没有线。
  dividedTaskRow: {
    borderTopColor: tokens.mobile.border,
    borderTopWidth: 1,
  },
  undividedTaskRow: {
    borderTopWidth: 0,
  },
  activeTaskRow: {
    borderLeftColor: tokens.mobile.primary,
    borderLeftWidth: 3,
    paddingLeft: tokens.mobileSpace.sm,
  },
  focusedTaskRow: {
    borderColor: tokens.mobile.primary,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 2,
  },
  taskTime: { lineHeight: 16.5, width: 54 },
  taskTitle: { fontWeight: '700', lineHeight: 18 },
  taskCopy: { lineHeight: 16.5 },
  taskBody: { flex: 1, gap: 2, minWidth: 0 },
} satisfies Record<string, ViewStyle | TextStyle>;
