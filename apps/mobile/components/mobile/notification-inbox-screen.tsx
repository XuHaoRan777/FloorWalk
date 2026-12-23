import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MobileEmptyState } from './mobile-empty-state';
import { useRouter, type Href } from 'expo-router';
import type { Notification, User } from '@libs/shared';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  View,
} from 'react-native';
import { FileText } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationsPage,
} from '../../lib/api/notifications';
import { userFacingError } from '../../lib/api';
import { useNotifications } from './notification-provider';
import { MobileButton, MobileText } from './manager-ui';
import { MobileErrorState } from './mobile-error-state';
import { NotificationManagerHeader } from './notification-manager-header';
import { NotificationErrorHeader } from './notification-error-header';
import { notificationInboxStyles as styles } from './notification-inbox-screen.styles';
import {
  NotificationInboxAdmin,
  type NotificationInboxRow,
} from './notification-inbox-admin';
import tokens from '../../mobile-tokens.json';

const labels: Record<Notification['type'], string> = {
  item_rework: '检查项被打回',
  inspection_decided: '巡检已判定',
  inspection_overridden: '巡检结论已改判',
  critical_item_failed: '严重项不合格',
  task_overdue: '巡检任务逾期',
  manual_review_needed: '有检查项待人工审核',
  chat_message: '巡检有新消息',
};
const endReachedThreshold = 0.35;

function describe(notification: Notification) {
  if (notification.type === 'item_rework')
    return `${notification.payload.position}. ${notification.payload.reason}`;
  if (notification.type === 'inspection_decided')
    return `${notification.payload.status === 'passed' ? '通过' : '不合格'} · ${notification.payload.score} 分`;
  if ('position' in notification.payload)
    return `第 ${notification.payload.position} 项`;
  return notification.type === 'task_overdue'
    ? '请查看逾期任务'
    : '打开巡检聊天';
}

function createRows(notifications: Notification[]): NotificationInboxRow[] {
  const group = (key: 'unread' | 'read', title: string, items: Notification[]) =>
    items.length
      ? [
          { kind: 'section' as const, key, title },
          ...items.map((notification) => ({
            kind: 'notification' as const,
            key: notification.id,
            notification,
          })),
        ]
      : [];
  return [
    ...group('unread', '未读', notifications.filter((item) => !item.readAt)),
    ...group('read', '已读', notifications.filter((item) => item.readAt)),
  ];
}

function notificationTarget(notification: Notification, role: User['role']) {
  if (notification.type === 'chat_message')
    return `/chat/${notification.payload.inspectionId}` as const;
  if (role === 'admin')
    return notification.type === 'task_overdue'
      ? ('/admin/review' as const)
      : ({
          pathname: '/admin/review/[id]',
          params: {
            id: notification.payload.taskId,
            returnTo: 'notifications',
          },
        } as Href);
  if (
    notification.type === 'item_rework' ||
    notification.type === 'inspection_overridden'
  )
    return `/inspection/${notification.payload.taskId}?position=${notification.payload.position}` as const;
  return `/inspection/${notification.payload.taskId}` as const;
}

function formatNotificationTime(value: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function NotificationInboxScreen({ role }: { role: User['role'] }) {
  const router = useRouter();
  const { unreadCount, refreshUnreadCount, markReadLocally } = useNotifications();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAllRead, setMarkingAllRead] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadingMoreRef = useRef(false);
  const pageGeneration = useRef(0);

  const acceptPage = useCallback((page: NotificationsPage, append: boolean) => {
    setNotifications((current) => {
      if (!append) return page.notifications;
      const ids = new Set(current.map((item) => item.id));
      return [
        ...current,
        ...page.notifications.filter((item) => !ids.has(item.id)),
      ];
    });
    setNextCursor(page.nextCursor);
  }, []);

  const refresh = useCallback(
    async (syncCount = false) => {
      const generation = ++pageGeneration.current;
      loadingMoreRef.current = true;
      setLoadingMore(false);
      setRefreshing(true);
      setError(null);
      try {
        const page = await getNotifications();
        if (generation !== pageGeneration.current) return;
        acceptPage(page, false);
        if (syncCount) await refreshUnreadCount();
      } catch (cause) {
        if (generation === pageGeneration.current)
          setError(userFacingError(cause));
      } finally {
        if (generation === pageGeneration.current) {
          loadingMoreRef.current = false;
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [acceptPage, refreshUnreadCount],
  );

  useEffect(() => {
    void refresh();
    return () => {
      pageGeneration.current += 1;
    };
  }, [refresh]);

  const loadMore = useCallback(async () => {
    if (!nextCursor || loadingMoreRef.current || refreshing) return;
    const generation = pageGeneration.current;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setError(null);
    try {
      const page = await getNotifications(nextCursor);
      if (generation === pageGeneration.current) acceptPage(page, true);
    } catch (cause) {
      if (generation === pageGeneration.current)
        setError(userFacingError(cause));
    } finally {
      if (generation === pageGeneration.current) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  }, [acceptPage, nextCursor, refreshing]);

  const rows = useMemo(() => createRows(notifications), [notifications]);

  const markAllRead = useCallback(async () => {
    if (unreadCount === 0 || markingAllRead) return;
    setMarkingAllRead(true);
    setError(null);
    try {
      await markAllNotificationsRead();
      await Promise.all([refresh(), refreshUnreadCount()]);
    } catch (cause) {
      setError(userFacingError(cause));
    } finally {
      setMarkingAllRead(false);
    }
  }, [markingAllRead, refresh, refreshUnreadCount, unreadCount]);

  const openNotification = useCallback(
    async (notification: Notification) => {
      if (busyId) return;
      setBusyId(notification.id);
      setError(null);
      try {
        const wasUnread = !notification.readAt;
        if (wasUnread) {
          await markNotificationRead(notification.id);
          markReadLocally(true);
          setNotifications((current) =>
            current.map((item) =>
              item.id === notification.id
                ? { ...item, readAt: new Date().toISOString() }
                : item,
            ),
          );
        }
        router.push(notificationTarget(notification, role));
      } catch (cause) {
        setError(userFacingError(cause));
      } finally {
        setBusyId(null);
      }
    },
    [busyId, markReadLocally, role, router],
  );

  const renderRow = useCallback(
    ({ item }: { item: NotificationInboxRow }) => {
      if (item.kind === 'section')
        return (
          <MobileText
            accessibilityRole="header"
            role="title"
            size="lg"
            style={[
              styles.sectionHeading,
              item.key === 'read' && rows[0]?.key !== 'read' && styles.laterSection,
            ]}
            testID={`notification-section-${item.key}`}
          >
            {item.title}
          </MobileText>
        );

      const notification = item.notification;
      return (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${labels[notification.type]}，${describe(notification)}`}
          disabled={busyId !== null}
          onPress={() => void openNotification(notification)}
          style={({ pressed }) => [
            styles.notificationRow,
            pressed && styles.pressedRow,
          ]}
          testID={`notification-${notification.id}`}
        >
          <View
            accessibilityLabel={notification.readAt ? '已读' : '未读'}
            style={notification.readAt ? styles.readDot : styles.unreadDot}
          />
          <View style={styles.notificationCopy}>
            <MobileText
              role="fixed"
              size="base"
              numberOfLines={2}
              style={notification.readAt ? styles.readTitle : styles.unreadTitle}
            >
              {labels[notification.type]}
            </MobileText>
            <MobileText
              size="sm"
              tone="muted"
              numberOfLines={2}
              style={styles.description}
            >
              {describe(notification)}
            </MobileText>
            <MobileText role="number" size="sm" tone="muted">
              {formatNotificationTime(notification.createdAt)}
            </MobileText>
          </View>
        </Pressable>
      );
    },
    [busyId, openNotification, rows],
  );

  if (role === 'admin') {
    return (
      <NotificationInboxAdmin
        error={error}
        loading={loading}
        loadingMore={loadingMore}
        notificationsLength={notifications.length}
        onLoadMore={() => void loadMore()}
        onRefresh={() => void refresh(true)}
        onRetry={() => void refresh()}
        refreshing={refreshing}
        unreadCount={unreadCount}
        markingAllRead={markingAllRead}
        onMarkAllRead={() => void markAllRead()}
        rows={rows}
        renderRow={renderRow}
        onBack={() =>
          router.canGoBack()
            ? router.back()
            : router.replace('/admin/today')
        }
      />
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <NotificationManagerHeader
        disabled={unreadCount === 0 || markingAllRead}
        loading={markingAllRead}
        onMarkAllRead={() => void markAllRead()}
      />
      <FlatList
        accessibilityLabel="通知收件箱"
        contentContainerStyle={
          notifications.length ? styles.notificationList : styles.emptyList
        }
        contentInsetAdjustmentBehavior="automatic"
        data={rows}
        keyExtractor={(item) => item.key}
        onEndReached={() => void loadMore()}
        onEndReachedThreshold={endReachedThreshold}
        onScroll={({ nativeEvent }) => {
          const { contentOffset, contentSize, layoutMeasurement } =
            nativeEvent;
          const distanceFromEnd =
            contentSize.height - layoutMeasurement.height - contentOffset.y;
          if (
            layoutMeasurement.height > 0 &&
            distanceFromEnd <= layoutMeasurement.height * endReachedThreshold
          )
            void loadMore();
        }}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            colors={[tokens.mobile.primary]}
            refreshing={refreshing}
            onRefresh={() => void refresh(true)}
          />
        }
        ListHeaderComponent={
          error && notifications.length ? (
            <NotificationErrorHeader
              message={error}
              onRetry={() => void refresh()}
            />
          ) : undefined
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.loadingState}>
              <ActivityIndicator
                accessibilityLabel="正在加载通知"
                color={tokens.mobile.primary}
              />
              <MobileText size="sm" tone="muted">
                正在加载通知…
              </MobileText>
            </View>
          ) : error ? (
            <View style={styles.errorState}>
              <MobileErrorState title="暂时无法加载通知。" />
              <MobileButton
                onPress={() => void refresh()}
                style={styles.retryButton}
                variant="secondary"
              >
                重试
              </MobileButton>
            </View>
          ) : (
            <MobileEmptyState
              title="暂无未读通知"
              description="有新的巡检消息时，会显示在这里。"
              icon={<FileText color={tokens.mobile.primaryText} size={20} />}
              style={styles.emptyState}
            />
          )
        }
        renderItem={renderRow}
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator
              accessibilityLabel="正在加载更多通知"
              color={tokens.mobile.primary}
              style={styles.loadingMore}
            />
          ) : undefined
        }
        testID="notification-inbox"
      />
    </SafeAreaView>
  );
}

