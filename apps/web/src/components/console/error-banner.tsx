import { CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** C09 出错状态：页面级横幅 / 字段级 role=alert / 局部失败可重试。 */
export function ErrorBanner({
  message,
  variant = 'page',
  onRetry,
  retryLabel = '重试',
}: {
  message: string;
  variant?: 'page' | 'field';
  onRetry?: () => void;
  retryLabel?: string;
}) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className={
        variant === 'field'
          ? 'fw-error-banner fw-error-banner--field'
          : 'fw-error-banner mb-5'
      }
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 break-all">{message}</span>
      {onRetry ? (
        <Button
          variant="outline"
          size="sm"
          className="fw-error-banner__retry"
          onClick={onRetry}
        >
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
