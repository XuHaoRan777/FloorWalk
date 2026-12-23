import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { statusLabel } from './labels';

export type StatusTone =
  | 'neutral'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'change'
  | 'muted';

/** C13 状态标签：文字与语义色同时表达，颜色取自 Web 语义变量层。 */
export function StatusTag({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: StatusTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      data-slot="status-tag"
      data-tone={tone}
      className={cn('fw-status-tag', className)}
    >
      {children}
    </span>
  );
}

export const inspectionTone: Record<keyof typeof statusLabel, StatusTone> = {
  draft: 'neutral',
  submitted: 'primary',
  in_review: 'primary',
  passed: 'success',
  rework: 'warning',
  failed: 'danger',
};

export function InspectionStatusTag({
  status,
  className,
}: {
  status: keyof typeof statusLabel;
  className?: string;
}) {
  return (
    <StatusTag tone={inspectionTone[status]} className={className}>
      {statusLabel[status]}
    </StatusTag>
  );
}

const decisionLabel = {
  pending: '待判定',
  pass: '通过',
  rework: '打回',
  fail: '不合格',
} as const;

const decisionTone: Record<keyof typeof decisionLabel, StatusTone> = {
  pending: 'neutral',
  pass: 'success',
  rework: 'warning',
  fail: 'danger',
};

export function DecisionStatusTag({
  result,
  className,
}: {
  result: keyof typeof decisionLabel;
  className?: string;
}) {
  return (
    <StatusTag tone={decisionTone[result]} className={className}>
      {decisionLabel[result]}
    </StatusTag>
  );
}
