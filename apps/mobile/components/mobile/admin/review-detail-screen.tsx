import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { BackHandler, Platform, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { FileText } from 'lucide-react-native';
import type { TaskItemDecisionRequest, TaskReview } from '@libs/shared';
import { reviewApi } from '../../../lib/api/review';
import { InspectionChatEntry } from '../inspection-chat-entry';
import { MobileText } from '../manager-ui';
import { MobileBackRow } from '../mobile-back-row';
import { MobileEmptyState } from '../mobile-empty-state';
import { MobileScoreBadge } from '../mobile-score-badge';
import { AdminPage } from './admin-ui';
import { ReviewDecisionBar } from './review-decision-bar';
import { ReviewItem } from './review-item';
import { reviewScore, reviewTime } from './review-format';
import { useAdminAction, useAdminResource } from './use-admin-data';
import { useAdminFocus } from './use-admin-focus';
import tokens from '../../../mobile-tokens.json';

export function ReviewDetailScreen({
  id,
  returnTo,
}: {
  id: string;
  returnTo: 'today' | 'review' | 'notifications';
}) {
  const router = useRouter();
  const fetcher = useCallback(() => reviewApi.task(id), [id]);
  const resource = useAdminResource(fetcher, null as TaskReview | null);
  const action = useAdminAction();
  const [now, setNow] = useState(Date.now());
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [pendingResult, setPendingResult] = useState<
    TaskItemDecisionRequest['result'] | null
  >(null);
  const task = resource.data;
  const contributorNames = [
    ...new Set(
      (task?.items ?? [])
        .map((item) => item.uploadedByName)
        .filter((name): name is string => name !== null),
    ),
  ];
  const selectedItem =
    task?.items.find((item) => item.id === selectedItemId) ??
    task?.items.find((item) => item.result === 'pending') ??
    task?.items[0];
  useAdminFocus(resource.load);
  const goBack = useCallback(() => {
    router.replace(
      returnTo === 'today'
        ? '/admin/today'
        : returnTo === 'notifications'
          ? '/admin/notifications'
          : '/admin/review',
    );
  }, [returnTo, router]);

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;

      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          goBack();
          return true;
        },
      );
      return () => subscription.remove();
    }, [goBack]),
  );
  const deadline = task ? new Date(task.dueAt).getTime() + 60 * 60_000 : 0;
  useEffect(() => {
    if (!deadline) return;
    const timer = setTimeout(
      () => setNow(Date.now()),
      Math.max(0, deadline - Date.now()) + 1,
    );
    return () => clearTimeout(timer);
  }, [deadline]);

  async function decide(itemId: string, decision: TaskItemDecisionRequest) {
    let saved = false;
    await action.run(async () => {
      setPendingResult(decision.result);
      try {
        resource.setData(await reviewApi.decide(id, itemId, decision));
        setNow(Date.now());
        saved = true;
      } finally {
        setPendingResult(null);
      }
    }, '判定已保存');
    return saved;
  }

  // FW-053 裁决 #3/#4/#7：二级页顶栏（返回行在上、标题在下，无品牌行，同记录详情）；
  // 可见标题＝任务名（审核接口 `name`），取不到退回模板名；heading 可访问名仍「审核详情」，模板名放摘要卡下一行。
  const header = (
    <View style={styles.header}>
      <MobileBackRow accessibilityLabel="返回" label="返回" onPress={goBack} />
      <MobileText
        accessibilityLabel="审核详情"
        accessibilityRole="header"
        numberOfLines={2}
        role="title"
        size="xl"
        style={textStyles.title}
      >
        {task ? task.name || task.templateName : '审核详情'}
      </MobileText>
    </View>
  );

  return (
    <AdminPage
      title="审核详情"
      header={header}
      visual="route"
      loading={resource.loading}
      busy={action.busy}
      error={action.error ?? resource.error}
      message={action.message}
      onRefresh={() => void resource.load()}
      fixedFooter={
        task && selectedItem ? (
          <ReviewDecisionBar
            key={selectedItem.id}
            task={task}
            item={selectedItem}
            busy={action.busy}
            loading={resource.loading}
            pendingResult={pendingResult}
            reworkLocked={now >= deadline}
            onDecide={decide}
          />
        ) : undefined
      }
    >
      {task ? (
        <>
          <View style={styles.summary} testID="review-summary">
            <View style={styles.summaryHeading}>
              <View style={styles.summaryText}>
                <MobileText numberOfLines={2} size="lg" style={textStyles.site}>
                  {task.site.name}
                </MobileText>
                <MobileText numberOfLines={2} size="sm" tone="muted">
                  {task.templateName}
                </MobileText>
              </View>
              <MobileScoreBadge
                result={task.inspectionStatus === 'passed' ? 'pass' : 'fail'}
                score={task.score}
              />
            </View>
            <View style={styles.summaryDetails}>
              {contributorNames.length ? (
                <MobileText numberOfLines={1} role="fixed" size="sm">
                  {`店长 ${contributorNames.join('、')}`}
                </MobileText>
              ) : null}
              <MobileText role="number" size="sm" tone="muted">
                {`${task.site.code} · ${task.taskDate}`}
              </MobileText>
              <MobileText role="number" size="sm" tone="muted">
                {`${reviewTime(task.startsAt)}–${reviewTime(task.dueAt)}`}
              </MobileText>
              <MobileText role="fixed" size="sm">
                {`${task.items.length} 个检查项 · ${reviewScore(task)}`}
              </MobileText>
              {task.decidedAt ? (
                <MobileText size="xs" tone="muted">
                  {`判定于 ${reviewTime(task.decidedAt)}，可逐条改判`}
                </MobileText>
              ) : null}
            </View>
          </View>
          {task.inspectionId ? (
            <InspectionChatEntry
              inspectionId={task.inspectionId}
              onOpen={(inspectionId) => router.push(`/chat/${inspectionId}`)}
              testID="review-chat-entry"
            />
          ) : null}
          {task.items.length === 0 ? (
            <MobileEmptyState
              icon={<FileText color={tokens.mobile.primaryText} size={20} />}
              title="此任务没有可判定的检查项。"
              style={styles.emptyState}
            />
          ) : null}
          {task.items.map((item) => (
            <ReviewItem
              key={item.id}
              item={item}
              selected={item.id === selectedItem?.id}
              onSelect={() => setSelectedItemId(item.id)}
            />
          ))}
        </>
      ) : null}
    </AdminPage>
  );
}

// 审核详情：二级页顶栏同记录详情（720:162），页边 20；摘要卡同记录详情摘要卡（1 px 浅描边、圆角 10、内边距 12、无阴影），
// 右侧圆形分数徽标 184:4（及格成功色、不及格危险色、待判定灰）；「巡检沟通」入口行在摘要卡下（裁决 #1）；
// 检查项为审核项卡逐张排列，判定条固定在底部。
const styles = {
  header: { gap: tokens.mobileSpace.sm, paddingBottom: tokens.mobileSpace.xs },
  summary: {
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    gap: tokens.mobileSpace.sm,
    padding: tokens.mobileSpace.md,
  },
  summaryHeading: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: tokens.mobileSpace.md,
  },
  summaryText: { flex: 1, gap: tokens.mobileSpace.xs, minWidth: 0 },
  summaryDetails: {
    borderTopColor: tokens.mobile.border,
    borderTopWidth: 1,
    gap: tokens.mobileSpace.xs,
    paddingTop: tokens.mobileSpace.sm,
  },
  emptyState: {
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.card,
    borderStyle: 'dashed',
    borderWidth: 1,
    minHeight: 140,
  },
} satisfies Record<string, ViewStyle>;

const textStyles = {
  // 同 MobilePageHeading 标题字号（20/25）。
  title: { fontSize: 20, lineHeight: 25 },
  // 同记录列表卡标题字重（系统字体 600）。
  site: { fontWeight: '600' },
} satisfies Record<string, TextStyle>;
