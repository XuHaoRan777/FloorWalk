import { useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { ArrowRight, FileText } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { InspectorTodayTask, TodayResponse } from '@libs/shared';
import { MobileBrandRow } from './mobile-brand-row';
import { MobileButton, MobileText } from './manager-ui';
import { MobileStatusTag } from './mobile-status-tag';
import { MobileSurfaceCard } from './manager-data-ui';
import { MobileEmptyState } from './mobile-empty-state';
import { MobileErrorState } from './mobile-error-state';
import { MobileListRow } from './mobile-list-row';
import { MobileLoadingState } from './mobile-loading-state';
import { MobileTaskRow } from './mobile-task-row';
import { TodayProgress } from './today-progress';
import { useTodayChatEntry } from './today-chat-entry';
import { useTodayListInfo } from './today-list-info';
import {
  formatMonthDay,
  formatReworkDeadline,
  formatTaskDate,
  formatTimeWindow,
} from './today-format';
import { todayStyles } from './today-screen.styles';
import tokens from '../../mobile-tokens.json';

const statusLabels: Record<InspectorTodayTask['status'], string> = {
  not_started: '未开始',
  in_progress: '进行中',
  submitted: '已完成',
  overdue: '逾期',
};

export function TodayScreen({
  today,
  todayError,
  managerName,
  refreshing,
  onRefresh,
  onOpenTask,
  onOpenChat,
}: {
  today: TodayResponse | null;
  todayError: string | null;
  managerName: string;
  refreshing: boolean;
  onRefresh: () => Promise<void>;
  onOpenTask: (taskId: string) => void;
  onOpenChat: (inspectionId: string) => void;
}) {
  const tasks = today?.tasks ?? [];
  const timezone = today?.timezone ?? 'Asia/Shanghai';
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(null);
  // 主卡焦点：进行中 > 逾期 > 未开始。典型/打回帧主卡都是进行中冷柜；
  // 逾期帧展示逾期主卡变体（取证时把进行中任务置已提交，使逾期任务成为焦点）。
  const featuredIndex = (() => {
    const inProgress = tasks.findIndex(
      (task) => task.status === 'in_progress',
    );
    if (inProgress >= 0) return inProgress;
    const overdue = tasks.findIndex((task) => task.status === 'overdue');
    if (overdue >= 0) return overdue;
    return tasks.findIndex((task) => task.status === 'not_started');
  })();
  const featured = featuredIndex >= 0 ? tasks[featuredIndex] : null;
  const chatEntry = useTodayChatEntry(featured, tasks);
  const listInfo = useTodayListInfo(today);
  const featuredReworkTitle = chatEntry.reworkItemTitle;
  // 列表副行：打回条目名 > 分数 > 模板名（首片帧 509:793 / 510:972）。
  // 打回条目名只对主卡焦点任务取详情（沟通入口已取）；演示数据其余任务无打回项。
  const listDescription = (task: InspectorTodayTask) => {
    const rework = task.id === featured?.id ? featuredReworkTitle : null;
    if (rework) return `${rework}待重拍`;
    const score = listInfo.scoreFor(task);
    if (score != null) return `${task.templateName} · ${score} 分`;
    return task.templateName;
  };
  const completed = tasks.filter((task) => task.status === 'submitted').length;
  const now = new Date().toISOString();

  const subline = today
    ? tasks.length > 0
      ? '已完成 / 今日计划'
      : `${formatMonthDay(now, timezone)} · 无排班`
    : todayError
      ? '今日安排未能读取'
      : '正在读取今日安排';

  const heading = (
    <View style={todayStyles.pageHeading}>
      <View style={todayStyles.pageHeadingText}>
        <MobileText role="title" size="xl">
          今日待巡
        </MobileText>
        <MobileText size="sm" tone="muted">
          {subline}
        </MobileText>
      </View>
      {today && tasks.length > 0 ? (
        <MobileText role="number" size="display" style={todayStyles.bigNumber}>
          {String(completed).padStart(2, '0')} /{' '}
          {String(tasks.length).padStart(2, '0')}
        </MobileText>
      ) : null}
    </View>
  );

  const resumeCard = featured ? (
    <MobileSurfaceCard style={todayStyles.resumeCard}>
      <View style={todayStyles.resumeHeading}>
        <MobileStatusTag
          status={featured.status}
          label={statusLabels[featured.status]}
        />
      </View>
      <View style={todayStyles.resumeCopy}>
        <MobileText size="lg" numberOfLines={2}>
          {featured.name}
        </MobileText>
        <MobileText role="number" size="sm" tone="muted">
          {formatTimeWindow(featured, timezone)}
          {featuredReworkTitle ? ` · ${featuredReworkTitle}待重拍` : ''}
        </MobileText>
      </View>
      <MobileButton
        accessibilityHint="打开当前可继续的巡检任务"
        onPress={() => onOpenTask(featured.id)}
        testID="today-resume-task"
        style={todayStyles.resumeButton}
      >
        {featured.status === 'overdue' ? '查看巡检任务' : '继续巡检'}
      </MobileButton>
      {chatEntry.inspectionId ? (
        <MobileListRow
          variant="entry"
          title={`巡检沟通${chatEntry.count > 0 ? ` · ${chatEntry.count} 条` : ''}`}
          trailing={<ArrowRight size={20} color={tokens.mobile.foreground} />}
          onPress={() => onOpenChat(chatEntry.inspectionId!)}
          testID="today-chat-entry"
        />
      ) : null}
    </MobileSurfaceCard>
  ) : today && tasks.length > 0 ? (
    <MobileEmptyState
      style={todayStyles.emptyState}
      icon={<FileText size={20} color={tokens.mobile.primaryText} />}
      title="今日巡检已全部完成"
      description={`${tasks.length} 项任务都已完成，可查看今日记录。`}
    />
  ) : null;

  const reworkNotice = chatEntry.reworkNotice ? (
    <View style={todayStyles.reworkNotice} testID="today-rework-notice">
      <MobileText size="xs" style={todayStyles.reworkNoticeText}>
        {`${chatEntry.reworkNotice.itemTitle}被打回，${formatReworkDeadline(chatEntry.reworkNotice.dueAt, timezone)} 前重拍`}
      </MobileText>
      <MobileButton
        onPress={() => onOpenTask(chatEntry.reworkNotice!.taskId)}
        style={todayStyles.reworkNoticeButton}
        testID="today-rework-button"
      >
        <Text style={todayStyles.reworkNoticeButtonLabel}>去重拍</Text>
      </MobileButton>
    </View>
  ) : null;

  return (
    <SafeAreaView style={todayStyles.screen} edges={['top']}>
      <View style={todayStyles.homeHeader}>
        <MobileBrandRow
          role="manager"
          siteName={today?.site?.name ?? ''}
          managerName={managerName}
          dateLabel={tasks[0]?.taskDate ? formatTaskDate(tasks[0].taskDate) : undefined}
          timestamp={now}
          timezone={timezone}
        />
      </View>
      {today ? (
        tasks.length > 0 ? (
          <FlatList
            contentContainerStyle={todayStyles.page}
            data={tasks}
            extraData={focusedTaskId}
            keyExtractor={(task) => task.id}
            refreshControl={
              <RefreshControl
                colors={[tokens.mobile.primary]}
                refreshing={refreshing}
                onRefresh={() => void onRefresh()}
              />
            }
            ListHeaderComponent={
              <View style={todayStyles.listHeader}>
                {heading}
                <TodayProgress tasks={tasks} />
                {reworkNotice}
                {resumeCard}
                <View style={todayStyles.taskHeading}>
                  <MobileText role="title" size="xl">
                    今日安排
                  </MobileText>
                  <MobileText size="sm" tone="muted">
                    按开始时间
                  </MobileText>
                </View>
              </View>
            }
            ListHeaderComponentStyle={todayStyles.listHeaderBottomSpacing}
            renderItem={({ item, index }) => (
              <MobileTaskRow
                accessibilityLabel={`查看 ${item.name} 任务详情`}
                first={index === 0}
                description={listDescription(item)}
                focused={focusedTaskId === item.id}
                onBlur={() => setFocusedTaskId(null)}
                onFocus={() => setFocusedTaskId(item.id)}
                onPress={() => onOpenTask(item.id)}
                status={item.status}
                statusLabel={statusLabels[item.status]}
                showDivider={false}
                testID={`today-task-${item.id}`}
                time={new Intl.DateTimeFormat('zh-CN', {
                  timeZone: timezone,
                  hour: '2-digit',
                  minute: '2-digit',
                  hourCycle: 'h23',
                }).format(new Date(item.startsAt))}
                title={item.name}
              />
            )}
            testID="today-task-list"
          />
        ) : (
          <View style={todayStyles.stateWrap} testID="today-task-list">
            {heading}
            <View style={todayStyles.emptyCenter}>
              <MobileEmptyState
                style={todayStyles.emptyState}
                icon={<FileText size={20} color={tokens.mobile.primaryText} />}
                title="今天没有巡检任务。"
                description="今日暂未安排巡检，可查看历史记录。"
              />
            </View>
          </View>
        )
      ) : (
        <View style={todayStyles.stateWrap}>
          {heading}
          {todayError ? (
            <MobileErrorState
              title="今日巡检任务读取失败"
              description="请重试以重新读取今日安排。"
              onRetry={() => void onRefresh()}
            />
          ) : (
            <MobileLoadingState variant="skeleton" />
          )}
        </View>
      )}
    </SafeAreaView>
  );
}
