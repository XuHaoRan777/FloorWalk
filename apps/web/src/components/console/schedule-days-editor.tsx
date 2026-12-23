import { Plus, Trash2 } from 'lucide-react';
import {
  followTemplateName,
  type ScheduleDay,
  type ScheduleTask,
} from '@libs/shared';
import { Button } from '@/components/ui/button';
import type { AdminTemplate } from '@/lib/api/admin';
import { StatusTag } from './status-tag';

type DraftTask = ScheduleTask & { key: string };
export type DraftScheduleDay = Omit<ScheduleDay, 'tasks'> & {
  tasks: DraftTask[];
};
const weekdayNames = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

export function draftDays(days?: ScheduleDay[]): DraftScheduleDay[] {
  return Array.from({ length: 7 }, (_, index) => {
    const day = days?.find((entry) => entry.weekday === index + 1);
    return {
      weekday: index + 1,
      enabled: day?.enabled ?? true,
      tasks: (day?.tasks ?? []).map((task) => ({
        ...task,
        key: crypto.randomUUID(),
      })),
    };
  });
}

export function ScheduleDaysEditor({
  days,
  templates,
  onChange,
}: {
  days: DraftScheduleDay[];
  templates: AdminTemplate[];
  onChange: (days: DraftScheduleDay[]) => void;
}) {
  const changeDay = (weekday: number, update: Partial<DraftScheduleDay>) =>
    onChange(
      days.map((day) =>
        day.weekday === weekday ? { ...day, ...update } : day,
      ),
    );
  const changeTask = (
    day: DraftScheduleDay,
    key: string,
    update: Partial<ScheduleTask>,
  ) =>
    changeDay(day.weekday, {
      tasks: day.tasks.map((task) =>
        task.key === key ? { ...task, ...update } : task,
      ),
    });
  return (
    <div className="fw-schedule-days">
      {days.map((day) => {
        const label = weekdayNames[day.weekday - 1];
        return (
          <fieldset
            key={day.weekday}
            className="fw-schedule-day"
            data-disabled={day.enabled ? undefined : true}
            aria-label={label}
          >
            <div className="fw-schedule-day__header">
              <label className="fw-schedule-day__toggle">
                <span className="fw-schedule-day__name">{label}</span>
                <input
                  type="checkbox"
                  className="fw-switch"
                  aria-label={`${label}启用`}
                  checked={day.enabled}
                  onChange={(event) =>
                    changeDay(day.weekday, { enabled: event.target.checked })
                  }
                />
                <span className="fw-schedule-day__state">
                  {day.enabled ? '已启用' : '已停用'}
                </span>
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!day.enabled || !templates.length}
                onClick={() =>
                  changeDay(day.weekday, {
                    tasks: [
                      ...day.tasks,
                      {
                        key: crypto.randomUUID(),
                        templateId: '',
                        name: '',
                        startsAt: '',
                        endsAt: '',
                      },
                    ],
                  })
                }
              >
                <Plus aria-hidden="true" />
                添加任务
              </Button>
            </div>
            <fieldset
              disabled={!day.enabled}
              className="fw-schedule-day__tasks"
              hidden={!day.tasks.length}
            >
              {day.tasks.map((task, index) => {
                const prefix = `${label}任务 ${index + 1}`;
                const overnight = Boolean(
                  task.startsAt && task.endsAt && task.endsAt <= task.startsAt,
                );
                return (
                  <div key={task.key} className="fw-schedule-task">
                    <label className="fw-config-form__field fw-schedule-task__name">
                      任务名
                      <input
                        type="text"
                        maxLength={50}
                        aria-label={`${prefix}任务名`}
                        className="fw-input"
                        value={task.name ?? ''}
                        onChange={(event) =>
                          changeTask(day, task.key, {
                            name: event.target.value,
                          })
                        }
                      />
                    </label>
                    <label className="fw-config-form__field fw-schedule-task__template">
                      模板
                      <select
                        aria-label={`${prefix}模板`}
                        required
                        className="fw-input"
                        value={task.templateId}
                        onChange={(event) => {
                          const templateId = event.target.value;
                          const previous = templates.find(
                            (template) => template.id === task.templateId,
                          );
                          const next = templates.find(
                            (template) => template.id === templateId,
                          );
                          changeTask(day, task.key, {
                            templateId,
                            name: followTemplateName(
                              task.name,
                              previous?.name,
                              next?.name,
                            ),
                          });
                        }}
                      >
                        <option value="">选择模板</option>
                        {templates.map((template) => (
                          <option key={template.id} value={template.id}>
                            {template.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="fw-config-form__field fw-schedule-task__time">
                      开始时刻
                      <input
                        type="time"
                        step={60}
                        required
                        aria-label={`${prefix}开始时刻`}
                        className="fw-input"
                        value={task.startsAt}
                        onChange={(event) =>
                          changeTask(day, task.key, {
                            startsAt: event.target.value,
                          })
                        }
                      />
                    </label>
                    <label className="fw-config-form__field fw-schedule-task__time">
                      结束时刻
                      <input
                        type="time"
                        step={60}
                        required
                        aria-label={`${prefix}结束时刻`}
                        className="fw-input"
                        value={task.endsAt}
                        onChange={(event) =>
                          changeTask(day, task.key, {
                            endsAt: event.target.value,
                          })
                        }
                      />
                    </label>
                    <div className="fw-schedule-task__end">
                      {overnight ? (
                        <StatusTag tone="change">次日结束</StatusTag>
                      ) : (
                        <span className="fw-schedule-task__same-day">
                          当日结束
                        </span>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`移除${prefix}`}
                        onClick={() =>
                          changeDay(day.weekday, {
                            tasks: day.tasks.filter(
                              (entry) => entry.key !== task.key,
                            ),
                          })
                        }
                      >
                        <Trash2 aria-hidden="true" />
                        移除
                      </Button>
                    </div>
                  </div>
                );
              })}
            </fieldset>
            {!day.tasks.length && (
              <p className="fw-schedule-day__empty">
                {day.enabled ? '这天暂无任务。' : '这天不安排任务。'}
              </p>
            )}
          </fieldset>
        );
      })}
    </div>
  );
}
