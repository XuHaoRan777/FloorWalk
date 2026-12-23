import { useCallback, useEffect, useRef, useState } from 'react';
import { MobileEmptyState } from './mobile-empty-state';
import {
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { InspectorTaskDetail } from '@libs/shared';
import { api, ApiError, userFacingError } from '../../lib/api';
import { ErrorBanner } from './error-banner';
import { MobileButton, MobileText } from './manager-ui';
import { MobileStatusTag } from './mobile-status-tag';
import { MobileBackRow } from './mobile-back-row';
import { InspectionChatEntry } from './inspection-chat-entry';

import { TaskItemCard } from './task-item-card';
import tokens from '../../mobile-tokens.json';

const hour = 60 * 60 * 1000;

function formatTime(value: string | number, timezone: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));
}

function formatDate(value: string, timezone: string) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value));
}

function formatTimeWindow(detail: InspectorTaskDetail) {
  const endsNextDay =
    formatDate(detail.startsAt, detail.timezone) !==
    formatDate(detail.dueAt, detail.timezone);
  return `${formatTime(detail.startsAt, detail.timezone)}～${endsNextDay ? '次日 ' : ''}${formatTime(detail.dueAt, detail.timezone)}`;
}

function operationWindow(
  detail: InspectorTaskDetail,
  item: InspectorTaskDetail['items'][number],
  now: number,
) {
  if (
    detail.inspectionStatus === 'passed' ||
    detail.inspectionStatus === 'failed'
  ) {
    return { canOperate: false, label: '判定已完成' };
  }

  const startsAt = Date.parse(detail.startsAt);
  const dueAt = Date.parse(detail.dueAt);
  if (now < startsAt - hour) {
    return {
      canOperate: false,
      label: `${formatTime(startsAt - hour, detail.timezone)} 起可开始`,
    };
  }
  if (now <= dueAt) {
    return {
      canOperate: true,
      label: `截止 ${formatTime(detail.dueAt, detail.timezone)}`,
    };
  }

  if (item.result === 'rework') {
    const reworkDeadline = dueAt + hour;
    if (now <= reworkDeadline) {
      return {
        canOperate: true,
        label: `重传截止 ${formatTime(reworkDeadline, detail.timezone)}`,
      };
    }
    return { canOperate: false, label: '重传时间已截止' };
  }
  if (!item.uploadedAt) {
    return { canOperate: false, label: '已过截止时间，未上传项不可操作' };
  }
  return { canOperate: false, label: '已过截止时间，不可操作' };
}

function taskStatus(detail: InspectorTaskDetail) {
  if (detail.status === 'not_started') return 'not_started' as const;
  if (detail.status === 'submitted') return 'submitted' as const;
  if (detail.status === 'overdue') return 'overdue' as const;
  return 'in_progress' as const;
}

export function TaskDetailScreen({
  id,
  taskName,
  focusPosition,
  onBack,
  onOpenChat,
  onUnauthorized,
  onTaskUpdated,
}: {
  id: string;
  taskName?: string;
  focusPosition?: number;
  onBack: () => void;
  onOpenChat: (inspectionId: string) => void;
  onUnauthorized: () => void;
  onTaskUpdated: () => Promise<void>;
}) {
  const [detail, setDetail] = useState<InspectorTaskDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(Date.now());
  const scrollRef = useRef<ScrollViewInstance | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      setDetail(await api.inspectorTask(id));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) onUnauthorized();
      setError(userFacingError(cause));
    } finally {
      setLoading(false);
    }
  }, [id, onUnauthorized]);

  const refreshAfterUpload = useCallback(async () => {
    await Promise.all([load(), onTaskUpdated()]);
  }, [load, onTaskUpdated]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  if (!detail) {
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <View style={styles.centered}>
          <MobileText size="base" tone="muted">
            {loading ? '正在加载任务详情…' : '暂时无法读取任务详情。'}
          </MobileText>
          <ErrorBanner message={error} />
          {!loading ? (
            <MobileButton onPress={() => void load()} variant="secondary">
              重新加载
            </MobileButton>
          ) : null}
        </View>
      </SafeAreaView>
    );
  }

  // FW-053 裁决 #7：可见标题＝任务名（今日接口已取到的任务名，见 inspection/[id].tsx），取不到退回模板名；
  // heading 可访问名仍「任务详情」。标题与模板名相同时元信息行不再重复模板名。
  const title = taskName ?? detail.templateName;
  return (
    <SafeAreaView
      testID="task-detail-screen"
      style={styles.screen}
      edges={['top', 'bottom']}
    >
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.page}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <MobileBackRow
            accessibilityLabel="返回上级页面"
            label="返回今日待巡"
            onPress={onBack}
          />
          <MobileText
            accessibilityLabel="任务详情"
            accessibilityRole="header"
            numberOfLines={2}
            role="title"
            size="xl"
            style={styles.title}
          >
            {title}
          </MobileText>
          <View style={styles.headerMeta}>
            {title === detail.templateName ? null : (
              <>
                <MobileText size="sm" style={styles.shrink} tone="muted">
                  {detail.templateName}
                </MobileText>
                <View style={styles.metaDot} />
              </>
            )}
            <MobileText role="number" size="sm" tone="muted">
              {formatTimeWindow(detail)}
            </MobileText>
          </View>
        </View>
        <View style={styles.taskStatus}>
          <MobileText role="fixed" size="sm" tone="muted">
            任务状态
          </MobileText>
          <MobileStatusTag status={taskStatus(detail)} />
        </View>
        {loading ? (
          <MobileText size="sm" tone="muted">
            正在更新任务详情…
          </MobileText>
        ) : null}
        <ErrorBanner message={error} />
        {detail.items.map((item) => {
          const operation = operationWindow(detail, item, now);
          return (
            <TaskItemCard
              key={item.id}
              taskId={detail.id}
              item={item}
              focused={item.position === focusPosition}
              onLayout={(event) => {
                if (item.position === focusPosition) {
                  scrollRef.current?.scrollTo({
                    y: event.nativeEvent.layout.y,
                    animated: true,
                  });
                }
              }}
              timezone={detail.timezone}
              canOperate={operation.canOperate}
              operationLabel={operation.label}
              onUnauthorized={onUnauthorized}
              onUploaded={refreshAfterUpload}
            />
          );
        })}
        {detail.items.length === 0 ? (
          <MobileEmptyState
            title="当前任务没有检查项。"
            style={styles.emptyState}
          />
        ) : null}
        {detail.inspectionId ? (
          <InspectionChatEntry
            inspectionId={detail.inspectionId}
            onOpen={onOpenChat}
            style={styles.chatEntry}
            testID="task-chat-entry"
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: tokens.mobile.background,
    flex: 1,
  },
  centered: {
    alignItems: 'center',
    flex: 1,
    gap: tokens.mobileSpace.md,
    justifyContent: 'center',
    padding: tokens.mobileSpace.lg,
  },
  // 二级页顶栏 720:162：返回行在上、标题区在下，随内容滚动；页边 20。
  page: {
    gap: tokens.mobileSpace.md,
    paddingBottom: tokens.mobileSpace.display,
    paddingHorizontal: tokens.mobileSpace.xl,
    paddingTop: tokens.mobileSpace.md,
  },
  header: { gap: tokens.mobileSpace.sm },
  // 同 MobilePageHeading 标题字号（20/25）。
  title: { fontSize: 20, lineHeight: 25 },
  headerMeta: {
    alignItems: 'center',
    columnGap: tokens.mobileSpace.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  shrink: { flexShrink: 1 },
  // 同记录详情副行「·」分隔：2×2 中点，避免 3 px 圆点读成项目符号。
  metaDot: {
    backgroundColor: tokens.mobile.mutedForeground,
    borderRadius: tokens.mobileRadius.pill,
    height: 2,
    width: 2,
  },
  // 下方第一项自带顶分隔线，这里不再画底线，避免两条线叠在一起。
  // 同记录详情顶部状态卡：1 px 描边、圆角 10、左右 12、44 高，与首项分隔线隔 12。
  taskStatus: {
    alignItems: 'center',
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: tokens.mobileSpace.md,
    minHeight: 44,
    paddingHorizontal: tokens.mobileSpace.md,
  },
  emptyState: {
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.control,
    borderStyle: 'dashed',
    borderWidth: 1,
  },
  chatEntry: { marginTop: tokens.mobileSpace.md },
});
