import { ArrowRight } from 'lucide-react-native';
import { useRouter, type Href } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import tokens from '../../../mobile-tokens.json';
import { classes } from '../styles';
import { MobileText } from '../manager-ui';
import { MobileBrandRow } from '../mobile-brand-row';
import { MobilePageHeading } from '../mobile-page-heading';
import { AdminNotificationBell } from './admin-notification-bell';

const entries: {
  href: Href;
  label: string;
  testID: string;
}[] = [
  {
    href: '/admin/accounts',
    label: '人员管理',
    testID: 'admin-entry-accounts',
  },
  {
    href: '/admin/sites',
    label: '门店管理',
    testID: 'admin-entry-sites',
  },
  {
    href: '/admin/templates',
    label: '模板',
    testID: 'admin-entry-templates',
  },
  {
    href: '/admin/ai-standards',
    label: 'AI 标准',
    testID: 'admin-entry-ai-standards',
  },
  {
    href: '/admin/schedules',
    label: '日程方案',
    testID: 'admin-entry-schedules',
  },
  {
    href: '/admin/site-schedules',
    label: '门店日程安排',
    testID: 'admin-entry-site-schedules',
  },
];

// FW-053 裁决 #3：一级 Tab 顶部品牌行＋页标题（同今日门店、审核），品牌行尾部挂通知铃铛（裁决 #2）。
// 入口用入口行 246:2 的版式（白底浅描边、圆角 10、内边距 8/12、间隙 12、编号 36 浅主色底片、标题 700），
// 同「巡检沟通」入口行；可访问名仍是入口名，不含编号。
export function AdminHomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView
      className={classes.mobileBackground}
      edges={['top']}
      style={{ flex: 1 }}
    >
      <ScrollView
        className={classes.mobileBackground}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <MobileBrandRow
            role="admin"
            organizationName="商家巡检管理"
            dateLabel=""
            timestamp={new Date().toISOString()}
            timezone="Asia/Shanghai"
            trailing={<AdminNotificationBell />}
          />
          <MobilePageHeading
            title="管理"
            subtitle="门店、模板与排班"
            titleSize="xl"
          />
        </View>
        <View style={styles.entries}>
          {entries.map(({ href, label, testID }, index) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={label}
              key={testID}
              onPress={() => router.push(href)}
              style={({ pressed }) => [
                styles.entry,
                pressed && styles.entryPressed,
              ]}
              testID={testID}
            >
              <View style={styles.entryNumber}>
                <MobileText role="number" size="sm" tone="primary">
                  {String(index + 1).padStart(2, '0')}
                </MobileText>
              </View>
              <View style={styles.entryBody}>
                <MobileText
                  numberOfLines={2}
                  role="fixed"
                  size="sm"
                  style={textStyles.entryTitle}
                >
                  {label}
                </MobileText>
              </View>
              <ArrowRight color={tokens.mobile.foreground} size={20} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = {
  content: {
    backgroundColor: tokens.mobile.background,
    flexGrow: 1,
    gap: tokens.mobileSpace.md,
    padding: tokens.mobileSpace.xl,
    paddingBottom: tokens.mobileSpace.display,
  },
  header: { gap: tokens.mobileSpace.md, paddingBottom: tokens.mobileSpace.xs },
  entries: { gap: tokens.mobileSpace.sm },
  entry: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    flexDirection: 'row',
    gap: tokens.mobileSpace.md,
    minHeight: 60,
    paddingHorizontal: tokens.mobileSpace.md,
    paddingVertical: tokens.mobileSpace.sm,
  },
  entryPressed: { backgroundColor: tokens.mobile.pressedBackground },
  entryNumber: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.primarySoft,
    borderRadius: tokens.mobileRadius.control,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  entryBody: { flex: 1, minWidth: 0 },
} satisfies Record<string, ViewStyle>;

const textStyles = {
  entryTitle: { fontWeight: '700', lineHeight: 18 },
} satisfies Record<string, TextStyle>;
