import { Bell } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import tokens from '../../mobile-tokens.json';

export function NotificationTabIcon({
  color,
  size,
  unreadCount,
}: {
  color: string;
  size: number;
  unreadCount: number;
}) {
  return (
    <View style={[styles.icon, { width: size, height: size }]}>
      <Bell color={color} size={size} />
      {unreadCount > 0 ? (
        <View
          accessibilityElementsHidden
          pointerEvents="none"
          style={styles.badge}
        >
          <Text style={styles.badgeText}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { overflow: 'visible', position: 'relative' },
  badge: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.danger,
    borderColor: tokens.mobile.surface,
    borderRadius: 8,
    borderWidth: 1.5,
    height: 16,
    justifyContent: 'center',
    minWidth: 16,
    paddingHorizontal: 2,
    position: 'absolute',
    right: -7,
    top: -5,
  },
  badgeText: {
    color: tokens.mobile.surface,
    fontSize: 8,
    fontWeight: '700',
    includeFontPadding: false,
    lineHeight: 10,
    textAlign: 'center',
  },
});
