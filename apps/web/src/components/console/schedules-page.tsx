import { useCallback, useEffect, useState } from 'react';
import {
  CalendarDays,
  CircleCheck,
  LoaderCircle,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import {
  scheduleDefinitionSchema,
  scheduleTaskNameForSave,
  type AdminSchedule,
} from '@libs/shared';
import { Button } from '@/components/ui/button';
import {
  createAdminSchedule,
  deleteAdminSchedule,
  getAdminSchedules,
  getAdminTemplates,
  updateAdminSchedule,
  type AdminTemplate,
} from '@/lib/api/admin';
import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import {
  draftDays,
  ScheduleDaysEditor,
  type DraftScheduleDay,
} from './schedule-days-editor';
import { ErrorBanner } from './error-banner';
import { EmptyIllustration } from './empty-illustration';
import { getErrorMessage } from './helpers';
import { PageHeader } from './page-header';

export function SchedulesPage() {
  const [schedules, setSchedules] = useState<AdminSchedule[]>([]);
  const [templates, setTemplates] = useState<AdminTemplate[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [name, setName] = useState('');
  const [days, setDays] = useState<DraftScheduleDay[]>(() => draftDays());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleting, setDeleting] = useState(false);
  const select = useCallback((schedule: AdminSchedule) => {
    setSelectedId(schedule.id);
    setName(schedule.name);
    setDays(draftDays(schedule.days));
    setIsNew(false);
    setError('');
    setNotice('');
  }, []);
  const load = useCallback(() => {
    setLoading(true);
    setError('');
    void Promise.all([getAdminSchedules(), getAdminTemplates()])
      .then(([allSchedules, allTemplates]) => {
        setSchedules(allSchedules);
        setTemplates(allTemplates);
        if (allSchedules[0]) select(allSchedules[0]);
        else {
          setSelectedId(null);
          setIsNew(false);
        }
      })
      .catch((reason: unknown) => setError(getErrorMessage(reason)))
      .finally(() => setLoading(false));
  }, [select]);
  useEffect(() => load(), [load]);

  const startNew = () => {
    setSelectedId(null);
    setIsNew(true);
    setName('');
    setDays(draftDays());
    setError('');
    setNotice('');
  };
  const save = async () => {
    const payloadDays = days.map((day) => ({
      ...day,
      tasks: day.tasks.map((task) => ({
        ...task,
        name: scheduleTaskNameForSave(
          task.name,
          templates.find((template) => template.id === task.templateId)?.name,
        ),
      })),
    }));
    const parsed = scheduleDefinitionSchema.safeParse({
      name,
      days: payloadDays,
    });
    if (!parsed.success) {
      setError('请填写方案名称，并为每条任务选择模板、开始与结束时刻。');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const saved = isNew
        ? await createAdminSchedule(parsed.data)
        : await updateAdminSchedule(selectedId!, parsed.data);
      setSchedules((all) =>
        all.some((schedule) => schedule.id === saved.id)
          ? all.map((schedule) => (schedule.id === saved.id ? saved : schedule))
          : [...all, saved],
      );
      select(saved);
      setNotice('日程方案已保存。');
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!selectedId) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await deleteAdminSchedule(selectedId);
      const remaining = schedules.filter(
        (schedule) => schedule.id !== selectedId,
      );
      setSchedules(remaining);
      if (remaining[0]) select(remaining[0]);
      else {
        setSelectedId(null);
        setIsNew(false);
      }
      setDeleting(false);
      setNotice('日程方案已删除。');
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  };
  const selectedName =
    schedules.find((schedule) => schedule.id === selectedId)?.name ?? '';
  // 刷新保留列表与编辑区，只在页头提示（与 FW-061 T01/T02 同口径）。
  const refreshing = loading && schedules.length > 0;
  return (
    <section
      className="fw-board fw-config fw-schedules-page"
      aria-busy={loading || busy}
    >
      <PageHeader
        title="日程方案"
        description="巡检配置"
        actions={
          <>
            {refreshing && (
              <span className="fw-board__refreshing" role="status">
                <LoaderCircle className="animate-spin" aria-hidden="true" />
                正在加载日程方案…
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={load}
              disabled={loading || busy}
            >
              <RotateCcw aria-hidden="true" />
              刷新
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={startNew}
              disabled={loading || busy}
            >
              <Plus aria-hidden="true" />
              新建方案
            </Button>
          </>
        }
      />
      <div id="schedule-error">
        <ErrorBanner message={error} />
      </div>
      <p
        role="status"
        className="fw-notice fw-config-notice"
        data-busy={busy || undefined}
        data-empty={!busy && !notice ? true : undefined}
      >
        {busy ? (
          <LoaderCircle className="animate-spin" aria-hidden="true" />
        ) : notice ? (
          <CircleCheck aria-hidden="true" />
        ) : null}
        {busy ? '正在保存日程配置…' : notice}
      </p>
      {loading && schedules.length === 0 ? (
        <p role="status" className="fw-state">
          <LoaderCircle className="animate-spin" aria-hidden="true" />
          正在加载日程方案…
        </p>
      ) : schedules.length === 0 && !isNew ? (
        error ? null : (
          <div className="fw-state fw-state--illustrated">
            <EmptyIllustration name="template" />
            <CalendarDays aria-hidden="true" />
            <p>暂无日程方案，点击「新建方案」开始配置。</p>
          </div>
        )
      ) : (
        <div className="fw-config-split">
          <aside className="fw-config-list" aria-label="日程方案列表">
            <div className="fw-config-list__header">
              <h2>已有方案</h2>
              <span>{schedules.length} 个</span>
            </div>
            <ul className="fw-config-list__items">
              {schedules.map((schedule) => (
                <li key={schedule.id}>
                  <button
                    type="button"
                    disabled={busy || loading}
                    aria-pressed={selectedId === schedule.id && !isNew}
                    onClick={() => select(schedule)}
                    className="fw-config-list__item"
                  >
                    <span>{schedule.name}</span>
                    <span>
                      {schedule.days.filter((day) => day.enabled).length} 天启用
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
          {(selectedId || isNew) && (
            <div className="fw-config-editor fw-schedule-editor">
              <form
                className="fw-config-editor__form"
                onSubmit={(event) => {
                  event.preventDefault();
                  void save();
                }}
                aria-describedby={error ? 'schedule-error' : undefined}
              >
                <fieldset disabled={busy}>
                  <label className="fw-config-form__field">
                    方案名称
                    <input
                      className="fw-input"
                      required
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                    />
                  </label>
                  <p className="fw-config-help">
                    时刻按商家时区执行；结束不晚于开始时，表示次日结束。停用某天后，这天不安排任务。
                  </p>
                  {!templates.length && (
                    <p className="fw-config-help" data-tone="warning">
                      暂无模板，请先到「模板」页创建，再添加任务。
                    </p>
                  )}
                  <ScheduleDaysEditor
                    days={days}
                    templates={templates}
                    onChange={setDays}
                  />
                  <div className="fw-config-actions">
                    <Button type="submit">
                      <Save aria-hidden="true" />
                      {isNew ? '创建方案' : '保存修改'}
                    </Button>
                    {isNew ? (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                          if (schedules[0]) select(schedules[0]);
                          else setIsNew(false);
                        }}
                      >
                        取消
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        className="fw-config-table__danger"
                        onClick={() => {
                          setError('');
                          setDeleting(true);
                        }}
                      >
                        <Trash2 aria-hidden="true" />
                        删除方案
                      </Button>
                    )}
                  </div>
                </fieldset>
              </form>
            </div>
          )}
        </div>
      )}
      <ConfirmDeleteDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="删除日程方案"
        description={`确定删除「${selectedName}」吗？被门店选用的方案不能删除。`}
        busy={busy}
        error={error}
        onConfirm={remove}
      />
    </section>
  );
}
