import { Pressable, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { MobileText } from './manager-ui';
import { MobileStatusTag, type MobileStatus } from './mobile-status-tag';

import tokens from '../../mobile-tokens.json';

// 稿「紧凑任务行」559:20：318x54，时间列 76、任务名 14 Bold、说明 11、状态底 70x24。
// 用在今日安排与管理员 today-task 项；本单元只做组件与对照页，接到页面留步骤六。
export function MobileCompactTaskRow({
  time,
  title,
  description,
  status,
  statusLabel,
  onPress,
  testID,
  accessibilityLabel,
}: {
  time: string;
  title: string;
  description?: string;
  status: MobileStatus;
  statusLabel?: string;
  onPress: () => void;
  testID?: string;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: tokens.mobile.primarySoft },
      ]}
    >
      <MobileText role="number" size="xs" tone="muted" style={styles.time}>
        {time}
      </MobileText>
      <View style={styles.body}>
        <MobileText size="base" numberOfLines={1} style={styles.title}>
          {title}
        </MobileText>
        {description ? (
          <MobileText size="xs" tone="muted" numberOfLines={1} style={styles.copy}>
            {description}
          </MobileText>
        ) : null}
      </View>
      <MobileStatusTag
        variant="compact"
        status={status}
        label={statusLabel}
        style={styles.tag}
      />
    </Pressable>
  );
}

const styles = {
  row: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    minHeight: 54,
  },
  time: { lineHeight: 14, marginTop: 7, width: 76 },
  body: { flex: 1, gap: 5, marginTop: 5, minWidth: 0 },
  title: { fontWeight: '700', lineHeight: 18 },
  copy: { lineHeight: 14 },
  tag: { marginTop: 11 },
} satisfies Record<string, ViewStyle | TextStyle>;
