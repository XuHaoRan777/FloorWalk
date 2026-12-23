import { useRouter } from 'expo-router';
import { useState } from 'react';
import { BarChart3, ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import type { AdminTodayTask } from '@libs/shared';
import tokens from '../../../mobile-tokens.json';
import { getAdminToday } from '../../../lib/api/dashboard';
import { reviewApi } from '../../../lib/api/review';
import { MobileText } from '../manager-ui';
import { MobileBrandRow } from '../mobile-brand-row';
import { MobileListCard } from '../mobile-list-card';
import { MobilePageHeading } from '../mobile-page-heading';
import { MobileStatusTag } from '../mobile-status-tag';
import { useSession } from '../session-provider';
import { formatTaskDate } from '../today-format';
import { AdminNotificationBell } from './admin-notification-bell';
import { AdminTodaySiteCard } from './admin-today-site-card';
import { AdminPage } from './admin-ui';
import { useAdminResource } from './use-admin-data';
import { useAdminFocus } from './use-admin-focus';

async function loadToday() {
  const [today, queue] = await Promise.all([
    getAdminToday(),
    reviewApi.queue(),
  ]);
  return {
    today,
    queue,
    pending: queue.filter((task) =>
      task.items.some(
        (item) => item.result === 'pending' && item.aiReviewStatus === 'manual',
      ),
    ),
  };
}

type SiteGroup = { site: AdminTodayTask['site']; tasks: AdminTodayTask[] };

function groupBySite(tasks: AdminTodayTask[]) {
  const groups = new Map<string, SiteGroup>();
  for (const task of tasks) {
    const group = groups.get(task.site.id) ?? { site: task.site, tasks: [] };
    group.tasks.push(task);
    groups.set(task.site.id, group);
  }
  return [...groups.values()];
}
export function AdminTodayScreen() {
  const router = useRouter();
  const { session } = useSession();
  const [dashboardFocused, setDashboardFocused] = useState(false);
  const resource = useAdminResource(
    loadToday,
    null as Awaited<ReturnType<typeof loadToday>> | null,
  );
  useAdminFocus(resource.load, true);
  const data = resource.data;
  const today = data?.today;
  const sites = groupBySite(today?.tasks ?? []);
  const managersByTaskId = new Map(
    (data?.queue ?? []).map((task) => [
      task.id,
      [
        ...new Set(
          task.items
            .map((item) => item.uploadedByName)
            .filter((name): name is string => name !== null),
        ),
      ],
    ]),
  );

  function openTask(id: string) {
    router.push({
      pathname: '/admin/review/[id]',
      params: { id, returnTo: 'today' },
    });
  }

  // FW-053 裁决 #3：一级 Tab 顶部品牌行＋页标题（同审核页）；日期取接口 date，格式同店长品牌行。
  // 铃铛是原页头已有的通知入口，挪进品牌行尾部插槽，可访问名与 testID 不变；底栏与铃铛铺开归 T04。
  const header = (
    <View style={styles.header}>
      <MobileBrandRow
        role="admin"
        organizationName={session?.user.org.name ?? ''}
        dateLabel={today ? formatTaskDate(today.date) : ''}
        timestamp={new Date().toISOString()}
        timezone={today?.timezone ?? 'Asia/Shanghai'}
        trailing={<AdminNotificationBell />}
      />
      <MobilePageHeading
        title="今日门店"
        subtitle="巡检完成与异常情况"
        titleSize="xl"
      />
    </View>
  );

  const dashboardEntry = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="打开总部看板"
      accessibilityHint="查看周月汇总、门店、店长和日期趋势"
      onPress={() => router.push('/admin/dashboard')}
      onFocus={() => setDashboardFocused(true)}
      onBlur={() => setDashboardFocused(false)}
      style={({ pressed }) => [
        styles.entryRow,
        pressed && styles.pressed,
        dashboardFocused && styles.focused,
      ]}
      testID="admin-dashboard-entry"
    >
      <View style={styles.entryLeading}>
        <BarChart3 color={tokens.mobile.primaryText} size={20} />
      </View>
      <View style={styles.entryText}>
        <MobileText role="fixed" size="sm" style={textStyles.entryTitle}>
          总部看板
        </MobileText>
        <MobileText size="xs" tone="muted">
          趋势与巡检分数
        </MobileText>
      </View>
      <ChevronRight color={tokens.mobile.mutedForeground} size={20} />
    </Pressable>
  );
  return (
    <AdminPage
      title="今日门店"
      header={header}
      loading={resource.loading}
      error={resource.error}
      visual="route"
      showBack={false}
      onRefresh={() => void resource.load()}
    >
      {dashboardEntry}
      {today && data ? (
        <>
          <View style={styles.summary} testID="admin-today-summary">
            {(
              [
                ['已完成', today.summary.completed, 'foreground'],
                ['预计任务', today.summary.expected, 'foreground'],
                [
                  '逾期',
                  today.summary.overdue,
                  today.summary.overdue ? 'danger' : 'foreground',
                ],
              ] as const
            ).map(([label, value, tone], index) => (
              <View
                key={label}
                style={[styles.summaryCell, index > 0 && styles.summaryDivider]}
              >
                <MobileText role="number" size="2xl" tone={tone}>
                  {value}
                </MobileText>
                <MobileText role="fixed" size="xs" tone="muted">
                  {label}
                </MobileText>
              </View>
            ))}
          </View>
          <View style={styles.section} testID="admin-today-warnings">
            <View style={styles.sectionHeading}>
              <MobileText
                role="fixed"
                size="lg"
                style={textStyles.sectionTitle}
              >
                门店现场进度
              </MobileText>
              <MobileText role="number" size="sm" tone="muted">
                {`${sites.length} 家有今日任务`}
              </MobileText>
            </View>
            {sites.length === 0 ? (
              <MobileText size="sm" tone="muted">
                今日无任务
              </MobileText>
            ) : null}
            <View style={styles.siteList} testID="admin-today-tasks">
              {sites.map(({ site, tasks }) => (
                <AdminTodaySiteCard
                  key={site.id}
                  managersByTaskId={managersByTaskId}
                  onOpenTask={openTask}
                  site={site}
                  tasks={tasks}
                  timezone={today.timezone}
                />
              ))}
            </View>
          </View>
          <View style={styles.section} testID="admin-today-pending">
            <View style={styles.sectionHeading}>
              <MobileText
                role="fixed"
                size="lg"
                style={textStyles.sectionTitle}
              >
                待处理现场
              </MobileText>
              <MobileText size="sm" tone="muted">
                审核队列
              </MobileText>
            </View>
            {data.pending.length === 0 ? (
              <MobileText size="sm" tone="muted">
                暂无待人工审核任务
              </MobileText>
            ) : (
              data.pending.map((task) => {
                const managerNames = managersByTaskId.get(task.id) ?? [];
                // 裁决 #4：主标题任务名，模板名放下一行（同审核页卡片）。
                return (
                  <MobileListCard
                    accessibilityLabel={`处理 ${task.site.name} ${task.templateName} 任务`}
                    key={task.id}
                    onPress={() => openTask(task.id)}
                    subtitle={
                      task.templateName === task.name
                        ? undefined
                        : task.templateName
                    }
                    testID={`pending-task-${task.id}`}
                    title={task.name}
                    trailing={<MobileStatusTag status="pending" label="待人工" />}
                  >
                    <View style={styles.pendingDetails}>
                      <MobileText numberOfLines={1} role="fixed" size="sm">
                        {task.site.name}
                      </MobileText>
                      {managerNames.length ? (
                        <MobileText numberOfLines={1} size="sm" tone="muted">
                          {`店长 ${managerNames.join('、')}`}
                        </MobileText>
                      ) : null}
                      <MobileText role="number" size="sm" tone="muted">
                        {task.taskDate}
                      </MobileText>
                    </View>
                  </MobileListCard>
                );
              })
            )}
          </View>
        </>
      ) : null}
    </AdminPage>
  );
}

// 今日门店：页头同审核页（品牌行与标题间 md）；看板入口照入口行 246:2（36 主色浅底图标位、标题 12/700）；
// 汇总为一张白底描边卡三等分，数字 24 文楷、标签 11 文楷，逾期有数时用危险色；
// 分区标题同审核页（16/500，右侧计数），门店卡与待处理卡间距 8。
const styles = {
  header: { gap: tokens.mobileSpace.md, paddingBottom: tokens.mobileSpace.xs },
  entryRow: {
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
  entryLeading: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.primarySoft,
    borderRadius: tokens.mobileRadius.control,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  entryText: { flex: 1, gap: 2, minWidth: 0 },
  pressed: { backgroundColor: tokens.mobile.pressedBackground },
  focused: { borderColor: tokens.mobile.primary, borderWidth: 2 },
  summary: {
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    flexDirection: 'row',
    paddingVertical: tokens.mobileSpace.md,
  },
  summaryCell: { alignItems: 'center', flex: 1, gap: 2 },
  summaryDivider: {
    borderLeftColor: tokens.mobile.border,
    borderLeftWidth: 1,
  },
  section: { gap: tokens.mobileSpace.sm },
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 32,
    paddingTop: tokens.mobileSpace.sm,
  },
  siteList: { gap: tokens.mobileSpace.sm },
  pendingDetails: { gap: tokens.mobileSpace.xs },
} satisfies Record<string, ViewStyle>;

const textStyles = {
  entryTitle: { fontWeight: '700', lineHeight: 18 },
  sectionTitle: { fontWeight: '500' },
} satisfies Record<string, TextStyle>;
