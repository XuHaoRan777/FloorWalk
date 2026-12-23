import type { ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';

export type FeedbackTone = 'success' | 'warning' | 'danger' | 'info';

const toneIcon = {
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleAlert,
  info: Info,
} as const;

/** 判定反馈横幅：文案全部由调用方给，组件内不写死业务文案。
    danger 用 alert/assertive，其余用 status/polite。 */
export function FeedbackBanner({
  tone,
  title,
  description,
  action,
  onDismiss,
}: {
  tone: FeedbackTone;
  title: string;
  description?: string;
  action?: ReactNode;
  onDismiss?: () => void;
}) {
  const Icon = toneIcon[tone];
  return (
    <div
      data-slot="feedback-banner"
      data-tone={tone}
      role={tone === 'danger' ? 'alert' : 'status'}
      aria-live={tone === 'danger' ? 'assertive' : 'polite'}
      className="fw-feedback"
    >
      <Icon className="fw-feedback__icon" aria-hidden="true" />
      <div className="fw-feedback__body">
        <p className="fw-feedback__title">{title}</p>
        {description ? (
          <p className="fw-feedback__desc">{description}</p>
        ) : null}
      </div>
      {action ? <div className="fw-feedback__action">{action}</div> : null}
      {onDismiss ? (
        <button
          type="button"
          className="fw-feedback__dismiss"
          aria-label="关闭提示"
          onClick={onDismiss}
        >
          <X aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
