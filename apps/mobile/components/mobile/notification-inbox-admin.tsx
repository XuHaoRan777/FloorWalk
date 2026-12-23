import type { ReactElement } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Notification } from '@libs/shared';
import { FileText } from 'lucide-react-native';
import { MobileButton, MobileText } from './manager-ui';
import { MobileBackRow } from './mobile-back-row';
import { MobileEmptyState } from './mobile-empty-state';
import { MobileErrorState } from './mobile-error-state';
import { MobilePageHeading } from './mobile-page-heading';
import { NotificationBulkReadButton } from './notification-bulk-read-button';
import { NotificationErrorHeader } from './notification-error-header';
import { notificationInboxStyles as styles } from './notification-inbox-screen.styles';
import tokens from '../../mobile-tokens.json';

export type NotificationInboxRow =
  | { kind: 'section'; key: string; title: string }
  | { kind: 'notification'; key: string; notification: Notification };

// 管理员通知页：FW-053 裁决 #2 起由一级页右上铃铛推入，按裁决 #3 用二级页顶栏（返回行在上、标题在下，无品牌行，同总部看板）。
// 标题行、分组、通知行、空态与错误态照店长通知页（同一套行渲染与样式），可见文字仍是管理员版原文。
export function NotificationInboxAdmin({
  error,
  loading,
  loadingMore,
  notificationsLength,
  unreadCount,
  markingAllRead,
  onLoadMore,
  onMarkAllRead,
  onRefresh,
  onRetry,
  refreshing,
  rows,
  renderRow,
  onBack,
}: {
  error: string | null;
  loading: boolean;
  loadingMore: boolean;
  notificationsLength: number;
  unreadCount: number;
  markingAllRead: boolean;
  onLoadMore: () => void;
  onMarkAllRead: () => void;
  onRefresh: () => void;
  onRetry: () => void;
  refreshing: boolean;
  rows: NotificationInboxRow[];
  renderRow: (info: { item: NotificationInboxRow }) => ReactElement;
  onBack: () => void;
}) {
  return (
    <SafeAreaView
      style={styles.screen}
      edges={['top']}
      testID="admin-notification-screen"
    >
      <View style={headerStyles.header}>
        <MobileBackRow accessibilityLabel="返回" label="返回" onPress={onBack} />
        <View style={headerStyles.titleRow}>
          <MobilePageHeading
            title="通知"
            titleSize="xl"
            style={headerStyles.heading}
          />
          <NotificationBulkReadButton
            appearance="link"
            disabled={unreadCount === 0 || markingAllRead}
            loading={markingAllRead}
            onPress={onMarkAllRead}
          />
        </View>
      </View>
      <FlatList
        accessibilityLabel="通知收件箱"
        contentContainerStyle={
          notificationsLength ? styles.notificationList : styles.emptyList
        }
        contentInsetAdjustmentBehavior="automatic"
        data={rows}
        keyExtractor={(item) => item.key}
        onEndReached={onLoadMore}
        onEndReachedThreshold={0.35}
        onScroll={({ nativeEvent }) => {
          const { contentOffset, contentSize, layoutMeasurement } =
            nativeEvent;
          const distanceFromEnd =
            contentSize.height - layoutMeasurement.height - contentOffset.y;
          if (
            layoutMeasurement.height > 0 &&
            distanceFromEnd <= layoutMeasurement.height * 0.35
          )
            onLoadMore();
        }}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            colors={[tokens.mobile.primary]}
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        }
        ListHeaderComponent={
          error && notificationsLength ? (
            <NotificationErrorHeader message={error} onRetry={onRetry} />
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
              <MobileErrorState title={error} />
              <MobileButton
                onPress={onRetry}
                style={styles.retryButton}
                variant="secondary"
              >
                重试
              </MobileButton>
            </View>
          ) : (
            <MobileEmptyState
              title="暂无待处理通知"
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

const headerStyles = {
  // 二级页顶栏同总部看板：返回行与标题行间距 sm；标题行同店长通知页，「全部已读」在右侧。
  header: { gap: tokens.mobileSpace.sm },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.mobileSpace.md,
  },
  heading: { flex: 1 },
} as const;
