import { Pressable } from 'react-native';
import { MobileButton, MobileText } from './manager-ui';
import tokens from '../../mobile-tokens.json';

// 店长通知页（帧 661:4622、663:4706）把「全部已读」画成标题行右侧的主色文字操作，处理完置灰；
// 管理员通知页仍用次按钮（裁决 #2 归 FW-058）。两种外观的可访问名、禁用与「处理中…」文案相同。
export function NotificationBulkReadButton({
  appearance = 'button',
  disabled,
  loading,
  onPress,
}: {
  appearance?: 'button' | 'link';
  disabled: boolean;
  loading: boolean;
  onPress: () => void;
}) {
  const label = loading ? '处理中…' : '全部已读';
  if (appearance === 'link')
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled, busy: loading }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [styles.link, pressed && styles.linkPressed]}
      >
        {({ pressed }) => (
          <MobileText
            role="fixed"
            size="base"
            style={[
              styles.linkLabel,
              {
                color: disabled
                  ? tokens.mobile.disabledForeground
                  : pressed
                    ? tokens.mobile.primaryPressed
                    : tokens.mobile.primaryText,
              },
            ]}
          >
            {label}
          </MobileText>
        )}
      </Pressable>
    );
  return (
    <MobileButton
      disabled={disabled}
      onPress={onPress}
      variant="secondary"
    >
      {label}
    </MobileButton>
  );
}

const styles = {
  link: {
    alignItems: 'flex-end',
    borderRadius: tokens.mobileRadius.control,
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
  },
  linkPressed: { backgroundColor: tokens.mobile.primarySoft },
  linkLabel: { fontWeight: '500' },
} as const;
