import { useEffect, useState } from 'react';
import {
  CalendarDays,
  CircleCheckBig,
  ClipboardList,
  Clock3,
  LoaderCircle,
  RotateCcw,
} from 'lucide-react';
import type { AdminTodayResponse, TaskReview } from '@libs/shared';
import { getAdminToday, getTaskReview } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { ErrorBanner } from './error-banner';
import { EmptyIllustration } from './empty-illustration';
import { getErrorMessage } from './helpers';
import { PageHeader } from './page-header';
import { StatusTag, type StatusTone } from './status-tag';

const taskStatusLabel = {
  not_started: '未开始',
  in_progress: '进行中',
  submitted: '已提交',
  overdue: '逾期',
};

// 与 Mobile 今日门店同口径：进行中品牌色、已提交成功色、逾期危险色。
const taskStatusTone: Record<keyof typeof taskStatusLabel, StatusTone> = {
  not_started: 'neutral',
  in_progress: 'primary',
  submitted: 'success',
  overdue: 'danger',
};

export function TodayView({
  manualQueue,
  queueLoading,
  queueError,
  onRefreshQueue,
  onSelect,
}: {
  manualQueue: TaskReview[];
  queueLoading: boolean;
  queueError: string;
  onRefreshQueue: () => void;
  onSelect: (task: TaskReview) => void;
}) {
  const [data, setData] = useState<AdminTodayResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [opening, setOpening] = useState(false);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    void getAdminToday()
      .then((result) => active && setData(result))
      .catch((reason: unknown) => active && setError(getErrorMessage(reason)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [revision]);
  const openTask = async (id: string) => {
    setOpening(true);
    try {
      onSelect(await getTaskReview(id));
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setOpening(false);
    }
  };
  const warnings =
    data?.tasks.filter(
      (task) => task.criticalFailure || task.status === 'overdue',
    ) ?? [];
  const time = (value: string) =>
    new Intl.DateTimeFormat('zh-CN', {
      timeZone: data?.timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(value));
  // 刷新保留已有内容，只在页头提示（workspace-interaction：不让整页重新入场）。
  const refreshing = loading && data !== null;
  return (
    <div className="fw-board fw-today" aria-busy={loading || undefined}>
      <PageHeader
        title="今日视图"
        description={data?.date ?? '今日任务'}
        actions={
          <>
            {refreshing && (
              <span className="fw-board__refreshing" role="status">
                <LoaderCircle className="animate-spin" aria-hidden="true" />
                正在加载今日任务…
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => {
                setRevision((value) => value + 1);
                onRefreshQueue();
              }}
            >
              <RotateCcw aria-hidden="true" />
              刷新今日视图
            </Button>
          </>
        }
      />
      <ErrorBanner message={error} />
      {loading && !data ? (
        <p className="fw-state" role="status">
          <LoaderCircle className="animate-spin" aria-hidden="true" />
          正在加载今日任务…
        </p>
      ) : (
        data && (
          <dl
            aria-label="今日汇总"
            className="fw-board-metrics fw-today__metrics"
          >
            {(
              [
                {
                  label: '应完成',
                  value: data.summary.expected,
                  detail: '各店今日排定任务',
                  icon: ClipboardList,
                  tone: 'primary',
                  alert: false,
                },
                {
                  label: '已完成',
                  value: data.summary.completed,
                  detail: '按时交齐的任务',
                  icon: CircleCheckBig,
                  tone: 'success',
                  alert: false,
                },
                {
                  label: '逾期',
                  value: data.summary.overdue,
                  detail: '已过截止时间',
                  icon: Clock3,
                  tone: 'warning',
                  alert: data.summary.overdue > 0,
                },
              ] as const
            ).map(({ label, value, detail, icon: Icon, tone, alert }) => (
              <div
                key={label}
                className="fw-board-metric"
                data-tone={tone}
                data-alert={alert || undefined}
              >
                <dt>
                  <Icon aria-hidden="true" />
                  <span>{label}</span>
                </dt>
                <dd className="fw-web-number">{value}</dd>
                <span className="fw-board-metric__detail">{detail}</span>
              </div>
            ))}
          </dl>
        )
      )}
      <div className="fw-today__body" data-has-tasks={data ? 'true' : 'false'}>
        {data && (
          <section aria-label="警告" className="fw-today__warnings">
            <h2 className="fw-section-title">警告</h2>
            {warnings.length === 0 ? (
              <p className="fw-today-list fw-today-list__empty">今日暂无警告</p>
            ) : (
              <ul className="fw-today-list">
                {warnings.map((task) => (
                  <li key={task.id} className="fw-today-list__item">
                    <span className="fw-today-list__text">
                      <span className="fw-today-list__site">
                        {task.site.name}
                      </span>
                      {' · '}
                      {task.templateName}
                      {' · '}
                      <StatusTag tone="danger">
                        {[
                          task.criticalFailure && '严重项不合格',
                          task.status === 'overdue' && '任务逾期',
                        ]
                          .filter(Boolean)
                          .join('、')}
                      </StatusTag>
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={opening}
                      onClick={() => void openTask(task.id)}
                    >
                      查看任务
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
        {data && (
          <section aria-label="各店今日任务" className="fw-today__tasks">
            <h2 className="fw-section-title">各店今日任务</h2>
            {data.tasks.length === 0 ? (
              <div className="fw-state fw-state--illustrated">
                <EmptyIllustration name="today" />
                <CalendarDays aria-hidden="true" />
                <p>今日无任务</p>
              </div>
            ) : (
              <div className="fw-board-table">
                <div className="overflow-x-auto">
                  <table className="fw-data-table min-w-[40rem]">
                    <thead>
                      <tr>
                        <th>门店</th>
                        <th>任务</th>
                        <th>时间窗</th>
                        <th>状态</th>
                        <th className="text-right">分数</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.tasks.map((task) => (
                        <tr key={task.id}>
                          <td className="fw-today-table__wrap">
                            <span className="fw-board-site">
                              <span className="fw-board-site__name">
                                {task.site.name}
                              </span>
                              {!task.site.active && (
                                <StatusTag tone="danger">已停用</StatusTag>
                              )}
                            </span>
                          </td>
                          <td className="fw-today-table__wrap">
                            <span className="fw-today-task__name">
                              {task.name || task.templateName}
                            </span>
                            <span className="fw-today-task__template">
                              {task.templateName}
                            </span>
                          </td>
                          <td className="tabular-nums">
                            {time(task.startsAt)}–{time(task.dueAt)}
                          </td>
                          <td>
                            <StatusTag tone={taskStatusTone[task.status]}>
                              {taskStatusLabel[task.status]}
                            </StatusTag>
                          </td>
                          <td className="text-right tabular-nums">
                            {task.score === null ? (
                              <span className="fw-board-table__none">—</span>
                            ) : (
                              `${task.score} 分`
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}
        <section aria-label="待我处理" className="fw-today__pending">
          <h2 className="fw-section-title">待我处理</h2>
          <ErrorBanner message={queueError} />
          {queueLoading ? (
            <p role="status" className="fw-today-list fw-today-list__empty">
              <LoaderCircle className="animate-spin" aria-hidden="true" />
              正在加载待处理任务…
            </p>
          ) : manualQueue.length === 0 ? (
            <p className="fw-today-list fw-today-list__empty">
              暂无待人工审核任务
            </p>
          ) : (
            <ul className="fw-today-list">
              {manualQueue.map((task) => (
                <li key={task.id} className="fw-today-list__item">
                  <span className="fw-today-list__text">
                    <span className="fw-today-list__site">
                      {task.site.name}
                    </span>
                    {' · '}
                    {task.templateName}
                    {' · '}
                    <span className="fw-today-list__date">{task.taskDate}</span>
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onSelect(task)}
                  >
                    处理任务
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
