import { View } from 'react-native';
import { MobileBrandRow } from './mobile-brand-row';
import { MobilePageHeading } from './mobile-page-heading';
import { NotificationBulkReadButton } from './notification-bulk-read-button';
import { useSession } from './session-provider';
import { useToday } from './today-provider';
import { formatTaskDate } from './today-format';
import tokens from '../../mobile-tokens.json';

// 店长「通知」Tab 页头（帧 661:4622）：一级 Tab 顶部品牌行（FW-053 裁决 #3，同记录页），
// 下接「通知」标题行，「全部已读」在标题行右侧。门店、日期取 TodayProvider 已加载的今日数据，不另发请求。
export function NotificationManagerHeader({
  disabled,
  loading,
  onMarkAllRead,
}: {
  disabled: boolean;
  loading: boolean;
  onMarkAllRead: () => void;
}) {
  const { session } = useSession();
  const { today } = useToday();
  const brandDate = today?.tasks[0]?.taskDate;
  return (
    <View style={styles.header}>
      <MobileBrandRow
        role="manager"
        siteName={today?.site?.name ?? ''}
        managerName={session?.user.displayName ?? ''}
        dateLabel={brandDate ? formatTaskDate(brandDate) : undefined}
        timestamp={new Date().toISOString()}
        timezone={today?.timezone ?? 'Asia/Shanghai'}
      />
      <View style={styles.titleRow}>
        <MobilePageHeading title="通知" titleSize="xl" style={styles.heading} />
        <NotificationBulkReadButton
          appearance="link"
          disabled={disabled}
          loading={loading}
          onPress={onMarkAllRead}
        />
      </View>
    </View>
  );
}

const styles = {
  // 661:4622：品牌行文字底到标题字顶 22（figma.md「页头基准」），与记录页同取 md。
  header: { gap: tokens.mobileSpace.md },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.mobileSpace.md,
  },
  heading: { flex: 1 },
} as const;
