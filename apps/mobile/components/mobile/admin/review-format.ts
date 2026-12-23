import type { TaskReview, TaskReviewItem } from '@libs/shared';
import type { MobileStatus } from '../mobile-status-tag';

export function reviewTime(value: string | null) {
  return value
    ? new Intl.DateTimeFormat('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }).format(new Date(value))
    : '未上传';
}

export function reviewScore(task: TaskReview) {
  const status =
    task.inspectionStatus === 'passed'
      ? '通过'
      : task.inspectionStatus === 'failed'
        ? '不合格'
        : task.decidedAt
          ? '已判定'
          : '待判定';
  return `${status} · ${task.score === null ? '—' : task.score} 分`;
}

export const reviewResultLabels = {
  pass: '通过',
  rework: '打回',
  fail: '不合格',
} as const;

// FW-053 裁决 #5：未上传的待判项标签与「当前结论」都显示「待提交」（灰标签），已上传未判「待审」；同店长拍照页口径。
export function reviewItemStatus(item: TaskReviewItem): {
  status: MobileStatus;
  label: string;
} {
  if (item.result === 'pass') return { status: 'passed', label: '通过' };
  if (item.result === 'rework') return { status: 'rework', label: '打回' };
  if (item.result === 'fail') return { status: 'failed', label: '不合格' };
  return item.uploadedAt === null
    ? { status: 'not_started', label: '待提交' }
    : { status: 'pending', label: '待审' };
}
