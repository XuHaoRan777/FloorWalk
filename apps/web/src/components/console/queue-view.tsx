import { useState } from 'react';
import { ClipboardCheck, LoaderCircle, RotateCcw } from 'lucide-react';
import type { TaskReview } from '@libs/shared';
import { Button } from '@/components/ui/button';
import { ErrorBanner } from './error-banner';
import { EmptyIllustration } from './empty-illustration';
import { InspectionStatusTag } from './status-tag';
import { TaskListRow } from './task-list-row';
import { FilterCapsule } from './filter-capsule';

function formatClock(value: string | null) {
  if (!value) return '未提交';
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));
}

export function QueueView({
  canReview,
  onSelect,
  manualQueue,
  decidedToday,
  loading,
  error,
  onRefresh,
  siteFilter,
  onClearSiteFilter,
  selectedTaskId,
}: {
  canReview: boolean;
  onSelect: (task: TaskReview) => void;
  manualQueue: TaskReview[];
  decidedToday: TaskReview[];
  loading: boolean;
  error: string;
  onRefresh: () => void;
  siteFilter: { id: string; name: string } | null;
  onClearSiteFilter: () => void;
  selectedTaskId: string | null;
}) {
  const [activeQueue, setActiveQueue] = useState<'manual' | 'decided'>('manual');
  const empty = manualQueue.length === 0 && decidedToday.length === 0;

  function renderTasks(tasks: TaskReview[], manual: boolean) {
    if (tasks.length === 0)
      return (
        <p className="fw-state">
          {manual ? '当前没有待人工任务。' : '今天还没有已判定任务。'}
        </p>
      );

    return (
      <div className="divide-y divide-rule border-y border-rule">
        {tasks.map((task) => {
          const manualItems = task.items.filter(
            (item) =>
              item.result === 'pending' && item.aiReviewStatus === 'manual',
          );
          const submissionTime =
            task.submittedAt ?? manualItems[0]?.uploadedAt ?? task.createdAt;
          const reasons = manualItems
            .map(
              (item) =>
                `${item.title}：${item.aiReason ?? '等待管理员人工判定。'}`,
            )
            .join('；');

          const status =
            task.inspectionStatus ??
            (task.status === 'overdue' ? 'failed' : 'draft');

          return (
            <TaskListRow
              key={task.id}
              title={task.name || task.templateName}
              subtitle={
                <span className="fw-review-task-metadata">
                  <span className="fw-review-task-context">
                    {task.site.name}
                    {' · '}
                    <span className="font-mono">{task.site.code}</span>
                    {' · '}
                    {task.templateName}
                  </span>
                  <span className="fw-review-task-date">{task.taskDate}</span>
                  <span
                    className="fw-review-task-metadata-separator"
                    aria-hidden="true"
                  >
                    {' · '}
                  </span>
                  <span className="fw-review-task-time whitespace-nowrap">
                    {manual
                      ? `提交于 ${formatClock(submissionTime)}`
                      : `判定于 ${formatClock(task.decidedAt)}`}
                  </span>
                </span>
              }
              reason={manual ? reasons : undefined}
              score={task.score === null ? '待判定' : `${task.score} 分`}
              status={<InspectionStatusTag status={status} />}
              actionLabel={canReview ? '查看任务' : '查看详情'}
              disabled={Boolean(error)}
              current={selectedTaskId === task.id}
              taskId={task.id}
              onClick={() => onSelect(task)}
            />
          );
        })}
      </div>
    );
  }

  return (
    <div className="fw-dashboard fw-review-queue min-w-0">
      <div className="fw-page-heading fw-review-queue__heading">
        <h1>审核队列</h1>
        <div className="fw-review-queue__actions">
          <div
            role="group"
            aria-label="审核队列分段"
            className="fw-review-queue__segments"
          >
            <Button
              variant={activeQueue === 'manual' ? 'default' : 'outline'}
              size="sm"
              aria-pressed={activeQueue === 'manual'}
              onClick={() => setActiveQueue('manual')}
            >
              待人工{error ? '' : ` ${loading ? '…' : manualQueue.length}`}
            </Button>
            <Button
              variant={activeQueue === 'decided' ? 'default' : 'outline'}
              size="sm"
              aria-pressed={activeQueue === 'decided'}
              onClick={() => setActiveQueue('decided')}
            >
              今天已判定{error ? '' : ` ${loading ? '…' : decidedToday.length}`}
            </Button>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={loading}
          >
            <RotateCcw aria-hidden="true" />
            刷新队列
          </Button>
        </div>
      </div>
      <ErrorBanner message={error} />
      {siteFilter ? (
        <div className="mb-4">
          <FilterCapsule
            label="门店"
            value={siteFilter.name}
            onClear={onClearSiteFilter}
          />
        </div>
      ) : null}
      {loading ? (
        <p className="fw-state" role="status">
          <LoaderCircle className="animate-spin" aria-hidden="true" />
          正在加载审核队列…
        </p>
      ) : error && empty ? null : empty ? (
        <div className="fw-state fw-state--illustrated">
          <EmptyIllustration name="notification" />
          <ClipboardCheck aria-hidden="true" />
          <p>当前没有待人工或今日已判定任务。</p>
        </div>
      ) : (
        <section
          className="min-w-0 space-y-3"
          aria-labelledby={
            activeQueue === 'manual'
              ? 'manual-queue-heading'
              : 'decided-queue-heading'
          }
        >
          <h2
            id={
              activeQueue === 'manual'
                ? 'manual-queue-heading'
                : 'decided-queue-heading'
            }
          className="sr-only"
          >
            {activeQueue === 'manual' ? '待人工' : '今天已判定'}
          </h2>
          {activeQueue === 'manual'
            ? renderTasks(manualQueue, true)
            : renderTasks(decidedToday, false)}
        </section>
      )}
    </div>
  );
}
