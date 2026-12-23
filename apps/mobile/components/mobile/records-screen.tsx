import { useCallback, useEffect, useRef, useState } from 'react';
import { FileText } from 'lucide-react-native';
import { MobileEmptyState } from './mobile-empty-state';
import { MobileErrorState } from './mobile-error-state';
import { MobileBrandRow } from './mobile-brand-row';
import { MobileListCard } from './mobile-list-card';
import { MobilePageHeading } from './mobile-page-heading';
import { useToday } from './today-provider';
import { formatTaskDate as formatBrandTaskDate } from './today-format';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { InspectorRecordsResponse } from '@libs/shared';
import { ApiError, api, userFacingError } from '../../lib/api';
import { ErrorBanner } from './error-banner';

import { MobileButton, MobileText } from './manager-ui';
import { MobileStatusTag } from './mobile-status-tag';
import tokens from '../../mobile-tokens.json';

type RecordItem = InspectorRecordsResponse['items'][number];
type OpenRecord = Pick<RecordItem, 'id' | 'name' | 'templateName' | 'taskDate'>;

const statusLabels: Record<RecordItem['status'], string> = {
  draft: '草稿',
  submitted: '待审核',
  in_review: '审核中',
  rework: '待补交',
  failed: '未通过',
  passed: '已通过',
};

const taskStatusLabels: Record<
  NonNullable<RecordItem['taskStatus']>,
  string
> = {
  not_started: '未开始',
  in_progress: '进行中',
  submitted: '已提交',
  overdue: '逾期',
};

const inspectionStatusTags = {
  draft: 'pending',
  submitted: 'submitted',
  in_review: 'in_progress',
  rework: 'rework',
  failed: 'failed',
  passed: 'completed',
} as const;

const taskStatusTags = {
  not_started: 'not_started',
  in_progress: 'in_progress',
  submitted: 'submitted',
  overdue: 'overdue',
} as const;

function formatDate(value: string | null) {
  return value
    ? new Date(value).toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';
}

function formatTaskDate(item: RecordItem) {
  if (!item.taskDate) return formatDate(item.createdAt);
  const [, month, day] = item.taskDate.split('-');
  return `${month}月${day}日`;
}

function recordStatus(item: RecordItem) {
  if (item.taskStatus) {
    return {
      status: taskStatusTags[item.taskStatus],
      label: taskStatusLabels[item.taskStatus],
      description: `任务状态：${taskStatusLabels[item.taskStatus]}`,
    };
  }
  return {
    status: inspectionStatusTags[item.status],
    label: statusLabels[item.status],
    description: `巡检状态：${statusLabels[item.status]}`,
  };
}

export function RecordsScreen({
  managerName,
  onOpenRecord,
  onUnauthorized,
}: {
  managerName: string;
  onOpenRecord: (record: OpenRecord) => void;
  onUnauthorized: () => void;
}) {
  // 一级 Tab 顶部品牌行（FW-053 裁决表 #3，照 509:793）：门店名、时区与日期取今日页已加载的 TodayProvider，不另发请求。
  const { today } = useToday();
  const brandDate = today?.tasks[0]?.taskDate;
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestVersion = useRef(0);

  const loadFirstPage = useCallback(
    async (isRefresh = false) => {
      const version = ++requestVersion.current;
      setError(null);
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setLoadingMore(false);
      try {
        const page = await api.inspectorRecords();
        if (version !== requestVersion.current) return;
        setRecords(page.items);
        setNextCursor(page.nextCursor);
      } catch (cause) {
        if (version === requestVersion.current) {
          if (cause instanceof ApiError && cause.status === 401)
            onUnauthorized();
          setError(userFacingError(cause));
        }
      } finally {
        if (version === requestVersion.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [onUnauthorized],
  );

  useEffect(() => {
    void loadFirstPage();
  }, [loadFirstPage]);

  const loadMore = useCallback(async () => {
    if (!nextCursor || loadingMore || refreshing || loading) return;
    const version = requestVersion.current;
    setError(null);
    setLoadingMore(true);
    try {
      const page = await api.inspectorRecords(nextCursor);
      if (version !== requestVersion.current) return;
      setRecords((current) => [...current, ...page.items]);
      setNextCursor(page.nextCursor);
    } catch (cause) {
      if (version === requestVersion.current) {
        if (cause instanceof ApiError && cause.status === 401) onUnauthorized();
        setError(userFacingError(cause));
      }
    } finally {
      if (version === requestVersion.current) setLoadingMore(false);
    }
  }, [loading, loadingMore, nextCursor, onUnauthorized, refreshing]);

  const emptyMessage = loading
    ? '正在加载巡检记录…'
    : error
      ? '暂时无法加载巡检记录。'
      : '暂无巡检记录。';

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <MobileBrandRow
          role="manager"
          siteName={today?.site?.name ?? ''}
          managerName={managerName}
          dateLabel={brandDate ? formatBrandTaskDate(brandDate) : undefined}
          timestamp={new Date().toISOString()}
          timezone={today?.timezone ?? 'Asia/Shanghai'}
        />
        <MobilePageHeading title="巡检记录" titleSize="xl" />
      </View>
      <FlatList
        contentContainerStyle={styles.page}
        data={records}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          loading ? (
            <View style={styles.loadingState}>
              <ActivityIndicator
                accessibilityLabel="正在加载巡检记录"
                color={tokens.mobile.primary}
              />
              <MobileText size="base" tone="muted">
                正在加载巡检记录…
              </MobileText>
            </View>
          ) : error ? (
            <View style={styles.errorState}>
              <MobileErrorState title={emptyMessage} description={error} />
              <MobileButton
                onPress={() => void loadFirstPage()}
                style={styles.retryButton}
                variant="secondary"
              >
                重试
              </MobileButton>
            </View>
          ) : (
            <MobileEmptyState
              icon={<FileText color={tokens.mobile.primaryText} size={20} />}
              title={emptyMessage}
              description="完成巡检后，记录会显示在这里。"
              style={styles.emptyState}
            />
          )
        }
        ListFooterComponent={
          records.length === 0 ? undefined : nextCursor ? (
            <View style={styles.footer}>
              {loadingMore ? (
                <ActivityIndicator accessibilityLabel="正在加载更多" />
              ) : (
                <MobileButton
                  disabled={refreshing || loading}
                  onPress={() => void loadMore()}
                  variant="secondary"
                  testID="load-more-records"
                >
                  加载更多
                </MobileButton>
              )}
            </View>
          ) : (
            <MobileText
              role="fixed"
              size="sm"
              tone="muted"
              style={styles.endLabel}
            >
              没有更多了
            </MobileText>
          )
        }
        ListHeaderComponent={
          <View style={styles.listHeader}>
            {records.length ? (
              <View style={styles.sectionHeading}>
                <MobileText role="fixed" size="lg" style={styles.sectionTitle}>
                  近期记录
                </MobileText>
              </View>
            ) : null}
            {records.length ? <ErrorBanner message={error} /> : null}
            {error && records.length ? (
              <MobileButton
                onPress={() => void loadFirstPage()}
                variant="secondary"
              >
                重试
              </MobileButton>
            ) : null}
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadFirstPage(true)}
          />
        }
        renderItem={({ item }) => {
          const status = recordStatus(item);
          return (
            <MobileListCard
              accessibilityLabel={`查看 ${item.templateName} 巡检记录`}
              onPress={() => onOpenRecord(item)}
              testID={`record-row-${item.id}`}
              title={item.name}
              subtitle={
                item.templateName === item.name ? undefined : item.templateName
              }
              trailing={
                <MobileStatusTag status={status.status} label={status.label} />
              }
            >
              <View style={styles.recordBody}>
                <View style={styles.recordDetails}>
                  <MobileText role="number" size="sm" tone="muted">
                    {formatTaskDate(item)}
                  </MobileText>
                  <MobileText size="sm" tone="muted">
                    {status.description}
                  </MobileText>
                  <MobileText role="number" size="sm" tone="muted">
                    分数：{item.score === null ? '—' : `${item.score} 分`}
                  </MobileText>
                </View>
                <View style={styles.recordDates}>
                  <MobileText role="fixed" size="sm" tone="muted">
                    创建时间：{formatDate(item.createdAt)}
                  </MobileText>
                  <MobileText role="fixed" size="sm" tone="muted">
                    提交时间：{formatDate(item.submittedAt)}
                  </MobileText>
                </View>
              </View>
            </MobileListCard>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: tokens.mobile.background,
    flex: 1,
  },
  // 661:3544：品牌行文字底到标题字顶 22（figma.md「页头基准」），扣掉两行行高留白后取 md。
  header: {
    gap: tokens.mobileSpace.md,
    paddingHorizontal: tokens.mobileSpace.xl,
  },
  page: {
    gap: tokens.mobileSpace.sm,
    paddingBottom: tokens.mobileSpace.display,
    paddingHorizontal: tokens.mobileSpace.xl,
    paddingTop: tokens.mobileSpace.lg,
  },
  listHeader: { gap: tokens.mobileSpace.md },
  sectionHeading: { paddingTop: tokens.mobileSpace.lg },
  sectionTitle: { fontWeight: '500' },
  recordBody: { gap: tokens.mobileSpace.xs },
  emptyState: {
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.card,
    borderStyle: 'dashed',
    borderWidth: 1,
    marginTop: tokens.mobileSpace.xxl,
    minHeight: 166,
  },
  loadingState: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    minHeight: 360,
  },
  errorState: {
    alignItems: 'flex-start',
    gap: tokens.mobileSpace.md,
    paddingTop: tokens.mobileSpace.xxxl,
  },
  retryButton: { minWidth: 152 },
  footer: { alignItems: 'center', paddingTop: tokens.mobileSpace.md },
  endLabel: { paddingVertical: tokens.mobileSpace.lg, textAlign: 'center' },
  recordDetails: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: tokens.mobileSpace.sm,
  },
  recordDates: { gap: 2 },
});
