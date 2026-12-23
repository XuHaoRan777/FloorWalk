import { StatusTag } from './status-tag';

/** 通知行：未读/已读标签 + 描述 + 时间；皮肤跟随列表行的统一悬停语言。 */
export function NotificationRow({
  notification,
  title,
  description,
  busy,
  onOpen,
}: {
  notification: { readAt: string | null; createdAt: string };
  title: string;
  description: string;
  busy: boolean;
  onOpen: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        className="fw-notification-row flex w-full min-w-0 gap-3 px-2 py-4 text-left disabled:opacity-60"
        disabled={busy}
        onClick={onOpen}
      >
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-start justify-between gap-3">
            <span className="min-w-0 break-all text-sm font-medium">
              {title}
            </span>
            <StatusTag
              tone={notification.readAt ? 'muted' : 'primary'}
              className="shrink-0"
            >
              {notification.readAt ? '已读' : '未读'}
            </StatusTag>
          </span>
          <span className="mt-1 block break-all text-sm text-muted-foreground">
            {description}
          </span>
          <time
            className="mt-1 block text-xs text-muted-foreground"
            dateTime={notification.createdAt}
          >
            {new Intl.DateTimeFormat('zh-CN', {
              dateStyle: 'medium',
              timeStyle: 'short',
            }).format(new Date(notification.createdAt))}
          </time>
        </span>
      </button>
    </li>
  );
}
