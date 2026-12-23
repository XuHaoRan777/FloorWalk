import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable } from 'react-native';
import tokens from '../../../mobile-tokens.json';
import { useNotifications } from '../notification-provider';
import { NotificationTabIcon } from '../notification-tab-icon';

// 管理员一级页右上铃铛（FW-053 裁决 #2）：今日、审核、管理、我的四个一级页品牌行尾部插槽共用，
// 未读数取 NotificationProvider，角标超过 99 显示 99+；点击推入管理员通知页（二级页）。
export function AdminNotificationBell() {
  const router = useRouter();
  const { unreadCount } = useNotifications();
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`通知${unreadCount ? `，${unreadCount} 条未读` : ''}`}
      onPress={() => router.push('/admin/notifications')}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        height: 44,
        minWidth: 44,
        position: 'relative',
        borderWidth: focused ? 2 : 0,
        borderColor: tokens.mobile.primary,
        borderRadius: tokens.mobileRadius.control,
      }}
      testID="admin-notifications"
    >
      <NotificationTabIcon
        color={tokens.mobile.primary}
        size={24}
        unreadCount={unreadCount}
      />
    </Pressable>
  );
}
