import { useRouter } from 'expo-router';
import type { TaskReview } from '@libs/shared';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import tokens from '../../../mobile-tokens.json';
import { reviewApi } from '../../../lib/api/review';
import { MobileText } from '../manager-ui';
import { MobileBrandRow } from '../mobile-brand-row';
import { MobileListCard } from '../mobile-list-card';
import { MobilePageHeading } from '../mobile-page-heading';
import { MobileStatusTag } from '../mobile-status-tag';
import { useSession } from '../session-provider';
import { AdminPage } from './admin-ui';
import { reviewScore, reviewTime } from './review-format';
import { useAdminResource } from './use-admin-data';
import { useAdminFocus } from './use-admin-focus';
import { AdminNotificationBell } from './admin-notification-bell';

function taskStatus(task: TaskReview, pending: boolean) {
  if (pending) return { status: 'pending', label: '待处理' } as const;
  if (task.inspectionStatus === 'passed')
    return { status: 'completed', label: '已通过' } as const;
  if (task.inspectionStatus === 'failed')
    return { status: 'failed', label: '不合格' } as const;
  return { status: 'pending', label: '已判定' } as const;
}

export function ReviewQueueScreen() {
  const resource = useAdminResource(reviewApi.queue, [] as TaskReview[]);
  const router = useRouter();
  const { session } = useSession();
  useAdminFocus(resource.load, true);
  const manual = resource.data.filter((task) =>
    task.items.some(
      (item) => item.result === 'pending' && item.aiReviewStatus === 'manual',
    ),
  );
  const decided = resource.data.filter((task) => task.decidedAt !== null);
  function openTask(id: string) {
    router.push({
      pathname: '/admin/review/[id]',
      params: { id, returnTo: 'review' },
    });
  }

  function renderTasks(tasks: TaskReview[], pending: boolean) {
    return tasks.length === 0 ? (
      <MobileText size="sm" tone="muted">
        {pending ? '当前没有待人工任务。' : '今天还没有已判定任务。'}
      </MobileText>
    ) : (
      tasks.map((task) => {
        const contributorNames = [
          ...new Set(
            task.items
              .map((item) => item.uploadedByName)
              .filter((name): name is string => name !== null),
          ),
        ];
        const uploadedAt = task.items.find(
          (item) => item.uploadedAt !== null,
        )?.uploadedAt;
        const dateLabel = pending
          ? `提交于 ${reviewTime(task.submittedAt ?? uploadedAt ?? task.createdAt)}`
          : `判定于 ${reviewTime(task.decidedAt)}`;
        const status = taskStatus(task, pending);
        const manualItems = pending
          ? task.items.filter(
              (item) =>
                item.result === 'pending' && item.aiReviewStatus === 'manual',
            )
          : [];

        // FW-053 裁决 #4：卡片主标题为任务名，模板名放下一行（同巡检记录卡），门店名在正文首行。
        return (
          <MobileListCard
            accessibilityLabel={`查看 ${task.site.name} ${task.templateName} 审核详情`}
            key={task.id}
            onPress={() => openTask(task.id)}
            testID={`review-task-${task.id}`}
            title={task.name}
            subtitle={
              task.templateName === task.name ? undefined : task.templateName
            }
            trailing={
              <MobileStatusTag status={status.status} label={status.label} />
            }
          >
            <View style={styles.details}>
              <MobileText numberOfLines={1} role="fixed" size="sm">
                {task.site.name}
              </MobileText>
              {contributorNames.length ? (
                <MobileText numberOfLines={1} size="sm" tone="muted">
                  {`店长 ${contributorNames.join('、')}`}
                </MobileText>
              ) : null}
              <MobileText role="number" size="sm" tone="muted">
                {`${task.taskDate} · ${dateLabel}`}
              </MobileText>
              <View style={styles.metrics}>
                <MobileText role="number" size="sm" tone="muted">
                  {reviewScore(task)}
                </MobileText>
                <MobileText size="sm" tone="muted">
                  {`${task.items.length} 个检查项`}
                </MobileText>
              </View>
            </View>
            {manualItems.map((item) => (
              <View key={item.id} style={styles.manualItem}>
                <MobileText
                  role="fixed"
                  size="sm"
                  style={textStyles.manualTitle}
                >
                  {item.title}
                </MobileText>
                <MobileText size="xs" tone="muted">
                  {item.aiReason ?? '等待管理员人工判定。'}
                </MobileText>
              </View>
            ))}
          </MobileListCard>
        );
      })
    );
  }

  // FW-053 裁决 #3：一级 Tab 顶部品牌行＋页标题（同管理员「我的」）；裁决 #2：品牌行尾部挂通知铃铛（同今日门店）。
  const header = (
    <View style={styles.header}>
      <MobileBrandRow
        role="admin"
        organizationName={session?.user.org.name ?? ''}
        dateLabel=""
        timestamp={new Date().toISOString()}
        timezone="Asia/Shanghai"
        trailing={<AdminNotificationBell />}
      />
      <MobilePageHeading
        title="审核"
        subtitle="逐项查看照片与结论"
        titleSize="xl"
      />
    </View>
  );

  return (
    <AdminPage
      title="审核"
      header={header}
      loading={resource.loading}
      error={resource.error}
      showBack={false}
      visual="route"
      onRefresh={() => void resource.load()}
    >
      <View style={styles.section}>
        <View style={styles.sectionHeading}>
          <MobileText role="fixed" size="lg" style={textStyles.sectionTitle}>
            待处理
          </MobileText>
          <MobileText role="number" size="sm" tone="muted">
            {`${manual.length} 项`}
          </MobileText>
        </View>
        {renderTasks(manual, true)}
      </View>
      <View style={styles.section}>
        <View style={styles.sectionHeading}>
          <MobileText role="fixed" size="lg" style={textStyles.sectionTitle}>
            今天已判定
          </MobileText>
        </View>
        {renderTasks(decided, false)}
      </View>
    </AdminPage>
  );
}

// 审核队列：页头同「我的」（品牌行文字底到标题字顶取 md）；分区标题同巡检记录「近期记录」（16/500，计数右对齐），
// 卡片为列表卡片 178:165，卡间 8；待人工条目在卡内以顶分隔线分行列出。
const styles = {
  header: { gap: tokens.mobileSpace.md, paddingBottom: tokens.mobileSpace.xs },
  section: { gap: tokens.mobileSpace.sm },
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 32,
    paddingTop: tokens.mobileSpace.sm,
  },
  details: { gap: tokens.mobileSpace.xs },
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.mobileSpace.sm,
  },
  manualItem: {
    borderTopColor: tokens.mobile.border,
    borderTopWidth: 1,
    gap: 2,
    paddingTop: tokens.mobileSpace.sm,
  },
} satisfies Record<string, ViewStyle>;

const textStyles = {
  sectionTitle: { fontWeight: '500' },
  manualTitle: { fontWeight: '600' },
} satisfies Record<string, TextStyle>;
