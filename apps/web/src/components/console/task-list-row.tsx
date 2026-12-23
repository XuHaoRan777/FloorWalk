import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * C16 可点列表行：主标题 + 副行 + 可选理由 + 分数/状态 + 查看入口。
 * 整行仍是 button；悬停中性底 + 左 2px 主色条，当前行浅主底（§7.2）。
 */
export function TaskListRow({
  title,
  subtitle,
  reason,
  score,
  status,
  actionLabel,
  current = false,
  disabled = false,
  taskId,
  onClick,
  className,
}: {
  title: string;
  subtitle: ReactNode;
  reason?: string;
  score: string;
  status: ReactNode;
  actionLabel: string;
  current?: boolean;
  disabled?: boolean;
  taskId?: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      data-review-task-id={taskId}
      onClick={onClick}
      disabled={disabled}
      aria-current={current || undefined}
      className={cn(
        'fw-list-row grid min-w-0 w-full gap-3 py-4 text-left transition-colors xl:grid-cols-[minmax(0,1fr)_auto_auto] xl:items-center',
        className,
      )}
    >
      <span className="min-w-0">
        <span className="block break-all font-medium">{title}</span>
        <span className="mt-1 block break-all text-xs text-muted-foreground">
          {subtitle}
        </span>
        {reason ? (
          <span className="mt-2 block break-all text-sm text-muted-foreground">
            理由：{reason}
          </span>
        ) : null}
      </span>
      <span className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
        <span className="whitespace-nowrap">{score}</span>
        {status}
      </span>
      <span className="inline-flex items-center gap-1 text-sm text-primary xl:justify-self-end">
        {actionLabel}
        <ArrowRight className="size-4" aria-hidden="true" />
      </span>
    </button>
  );
}
