import type { ChatMessage as ChatMessageData } from '@libs/shared';
import { RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { formatTime } from './helpers';

const roleLabels = {
  store_manager: '店长',
  admin: '商家管理员',
} as const;

/** C45 聊天气泡：可见文字与可访问名称不变；发送中降低不透明度，失败保留内容可重试。 */
export function ChatMessage({
  message,
  onImageError,
  pending = false,
  failed = false,
  onRetry,
}: {
  message: ChatMessageData;
  onImageError: (messageId: string) => void;
  pending?: boolean;
  failed?: boolean;
  onRetry?: () => void;
}) {
  return (
    <li
      data-message-id={message.id}
      data-role={message.role}
      className={cn(
        'fw-chat-message min-w-0 border-l-2 pl-3 text-sm',
        pending && 'fw-chat-message--pending',
        failed && 'fw-chat-message--failed',
      )}
    >
      <p className="break-all font-medium">
        {message.displayName} · {roleLabels[message.role]} ·{' '}
        {formatTime(message.createdAt)}
      </p>
      {message.body && (
        <p className="mt-1 whitespace-pre-wrap break-all">{message.body}</p>
      )}
      {message.imageUrl && (
        <img
          className="mt-2 max-h-56 max-w-full object-contain"
          src={message.imageUrl}
          alt="聊天图片"
          onError={() => onImageError(message.id)}
        />
      )}
      {failed ? (
        <span className="mt-2 flex items-center gap-2">
          <span className="fw-field-error" role="alert">
            发送失败，内容已保留。
          </span>
          {onRetry ? (
            <Button variant="outline" size="sm" onClick={onRetry}>
              <RotateCcw aria-hidden="true" />
              重试
            </Button>
          ) : null}
        </span>
      ) : null}
    </li>
  );
}
