import { View } from 'react-native';
import { MobileBrandRow } from './mobile-brand-row';
import { MobilePageHeading } from './mobile-page-heading';
import { AdminNotificationBell } from './admin/admin-notification-bell';
import { useToday } from './today-provider';
import { formatTaskDate } from './today-format';
import tokens from '../../mobile-tokens.json';

// 「我的」两页页头（帧 740:532 / 740:659）：一级 Tab 顶部品牌行（FW-053 裁决 #3，与今日、记录、通知同一组件），
// 下接「我的」标题。店长门店、日期取 TodayProvider 已加载的今日数据，不另发请求。
export function ManagerProfileHeader({ managerName }: { managerName: string }) {
  const { today } = useToday();
  const brandDate = today?.tasks[0]?.taskDate;
  return (
    <View style={styles.header}>
      <MobileBrandRow
        role="manager"
        siteName={today?.site?.name ?? ''}
        managerName={managerName}
        dateLabel={brandDate ? formatTaskDate(brandDate) : undefined}
        timestamp={new Date().toISOString()}
        timezone={today?.timezone ?? 'Asia/Shanghai'}
      />
      <MobilePageHeading title="我的" titleSize="xl" />
    </View>
  );
}

// 管理员品牌行：帧 740:659 右侧位置给铃铛（裁决 #2，FW-058 T04），不显示日期；
// `/me` 只带商家名、不带时区，这里也无从取日期，所以日期位留空。
export function AdminProfileHeader({ organizationName }: { organizationName: string }) {
  return (
    <View style={styles.header}>
      <MobileBrandRow
        role="admin"
        organizationName={organizationName}
        dateLabel=""
        timestamp={new Date().toISOString()}
        timezone="Asia/Shanghai"
        trailing={<AdminNotificationBell />}
      />
      <MobilePageHeading title="我的" titleSize="xl" />
    </View>
  );
}

const styles = {
  // 同记录页、通知页：品牌行文字底到标题字顶 22（figma.md「页头基准」），扣行高留白后取 md。
  header: {
    gap: tokens.mobileSpace.md,
    paddingHorizontal: tokens.mobileSpace.xl,
  },
} as const;
