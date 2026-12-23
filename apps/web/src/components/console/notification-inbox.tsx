import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, LoaderCircle } from 'lucide-react';
import type { Notification } from '@libs/shared';
import { notificationSchema } from '@libs/shared';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/lib/api/notifications';
import { overlayScopeClass } from '@/lib/overlay-scope';
import { EmptyIllustration } from './empty-illustration';
import { ErrorBanner } from './error-banner';
import { getErrorMessage } from './helpers';
import { NotificationRow } from './notification-row';

const labels: Record<Notification['type'], string> = {
  item_rework: '检查项被打回',
  inspection_decided: '巡检已判定',
  inspection_overridden: '巡检结论已改判',
  critical_item_failed: '严重项不合格',
  task_overdue: '巡检任务逾期',
  manual_review_needed: '有检查项待人工审核',
  chat_message: '巡检有新消息',
};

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

export function NotificationInbox({
  onOpen,
}: {
  onOpen: (notification: Notification) => void;
}) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [count, setCount] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const refreshCount = useCallback(async () => {
    try {
      setCount((await getUnreadNotificationCount()).count);
    } catch (reason) {
      setError(getErrorMessage(reason));
    }
  }, []);

  const refreshList = useCallback(async () => {
    setBusy(true);
    try {
      const result = await getNotifications();
      setNotifications(result.notifications.slice(0, 20));
      setError('');
      await refreshCount();
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  }, [refreshCount]);

  useEffect(() => {
    void refreshCount();
    const timer = window.setInterval(() => void refreshCount(), 30_000);
    return () => window.clearInterval(timer);
  }, [refreshCount]);

  useEffect(() => {
    if (open) void refreshList();
  }, [open, refreshList]);

  async function openNotification(notification: Notification) {
    if (busy) return;
    setBusy(true);
    try {
      if (!notification.readAt) await markNotificationRead(notification.id);
      const read = notificationSchema.parse({
        ...notification,
        readAt: notification.readAt ?? new Date().toISOString(),
      });
      setNotifications((current) =>
        current.map((item) => (item.id === read.id ? read : item)),
      );
      setCount((current) =>
        Math.max(0, current - (notification.readAt ? 0 : 1)),
      );
      setOpen(false);
      onOpen(read);
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  async function markAllRead() {
    setBusy(true);
    try {
      await markAllNotificationsRead();
      const readAt = new Date().toISOString();
      setNotifications((current) =>
        current.map((item) => ({ ...item, readAt })),
      );
      setCount(0);
      setError('');
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        ref={triggerRef}
        variant="ghost"
        size="icon"
        aria-label={`通知${count ? `，${count} 条未读` : ''}`}
        title="通知"
        onClick={() => setOpen(true)}
        className="fw-notification-bell relative"
      >
        <Bell aria-hidden="true" />
        {count > 0 && (
          <span className="fw-notification-bell__badge">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          className={`fw-notification-inbox w-full sm:max-w-md ${overlayScopeClass() ?? ''}`}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            triggerRef.current?.focus();
          }}
        >
          <SheetHeader className="fw-notification-inbox__header">
            <div className="fw-notification-inbox__titlebar">
              <SheetTitle>通知</SheetTitle>
              <Button
                variant="outline"
                size="sm"
                disabled={busy || count === 0}
                onClick={() => void markAllRead()}
              >
                <CheckCheck aria-hidden="true" />
                全部已读
              </Button>
            </div>
            <SheetDescription>最近 20 条</SheetDescription>
          </SheetHeader>
          <div aria-live="polite" className="fw-notification-inbox__body">
            <ErrorBanner message={error} />
            {busy && (
              <p role="status" className="fw-notification-inbox__status">
                <LoaderCircle className="animate-spin" aria-hidden="true" />
                正在更新…
              </p>
            )}
            {!busy && notifications.length === 0 && (
              <div className="fw-notification-inbox__empty">
                <EmptyIllustration name="notification" />
                <p>暂无通知</p>
              </div>
            )}
            {notifications.length > 0 && (
              <ul className="fw-notification-inbox__list">
                {notifications.map((notification) => (
                  <NotificationRow
                    key={notification.id}
                    notification={notification}
                    title={labels[notification.type]}
                    description={describe(notification)}
                    busy={busy}
                    onOpen={() => void openNotification(notification)}
                  />
                ))}
              </ul>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
