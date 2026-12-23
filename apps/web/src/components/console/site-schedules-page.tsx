import { useCallback, useEffect, useState } from 'react';
import { CircleCheck, ListChecks, LoaderCircle, RotateCcw } from 'lucide-react';
import type { AdminSchedule, AdminSiteSchedule } from '@libs/shared';
import { Button } from '@/components/ui/button';
import {
  addAdminSiteScheduleSkips,
  assignAdminSiteSchedule,
  deleteAdminSiteScheduleSkip,
  getAdminSchedules,
  getAdminSiteSchedules,
} from '@/lib/api/admin';
import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { ErrorBanner } from './error-banner';
import { getErrorMessage } from './helpers';
import { PageHeader } from './page-header';
import { SiteSchedulesTable, type SkipToDelete } from './site-schedules-table';

export function SiteSchedulesPage() {
  const [sites, setSites] = useState<AdminSiteSchedule[]>([]);
  const [schedules, setSchedules] = useState<AdminSchedule[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [scheduleId, setScheduleId] = useState('');
  const [startsOn, setStartsOn] = useState('');
  const [endsOn, setEndsOn] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  // 两组批量表单各自显示忙碌：只标出正在提交的那一组按钮。
  const [busyAction, setBusyAction] = useState<'assign' | 'skips' | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleting, setDeleting] = useState<SkipToDelete | null>(null);
  const load = useCallback(() => {
    setLoading(true);
    setError('');
    void Promise.all([getAdminSiteSchedules(), getAdminSchedules()])
      .then(([allSites, allSchedules]) => {
        setSites(allSites);
        setSchedules(allSchedules);
        setSelectedIds([]);
        setScheduleId('');
      })
      .catch((reason: unknown) => setError(getErrorMessage(reason)))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => load(), [load]);
  const assign = async () => {
    setBusy(true);
    setBusyAction('assign');
    setError('');
    setNotice('');
    try {
      setSites(
        await assignAdminSiteSchedule({
          siteIds: selectedIds,
          scheduleId: scheduleId || null,
        }),
      );
      setNotice(`已为 ${selectedIds.length} 家门店更新方案。`);
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
      setBusyAction(null);
    }
  };
  const addSkips = async () => {
    if (!startsOn || !endsOn || startsOn > endsOn) {
      setError('请选择有效的起止日期，结束日期不能早于开始日期。');
      return;
    }
    setBusy(true);
    setBusyAction('skips');
    setError('');
    setNotice('');
    try {
      setSites(
        await addAdminSiteScheduleSkips({
          siteIds: selectedIds,
          startsOn,
          endsOn,
          note: note || null,
        }),
      );
      setNotice(`已为 ${selectedIds.length} 家门店添加跳过日期。`);
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
      setBusyAction(null);
    }
  };
  const removeSkip = async () => {
    if (!deleting) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await deleteAdminSiteScheduleSkip(deleting.id);
      setSites((all) =>
        all.map((site) => ({
          ...site,
          skippedRanges: site.skippedRanges.filter(
            (range) => range.id !== deleting.id,
          ),
        })),
      );
      setDeleting(null);
      setNotice('跳过日期区间已删除。');
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  };
  // 刷新保留门店表，只在页头提示（与 FW-061 T01/T02 同口径）。
  const refreshing = loading && sites.length > 0;
  return (
    <section
      className="fw-board fw-config fw-site-schedules"
      aria-busy={loading || busy}
    >
      <PageHeader
        title="门店日程安排"
        description="巡检配置"
        actions={
          <>
            {refreshing && (
              <span className="fw-board__refreshing" role="status">
                <LoaderCircle className="animate-spin" aria-hidden="true" />
                正在加载门店安排…
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              disabled={loading || busy}
              onClick={load}
            >
              <RotateCcw aria-hidden="true" />
              刷新
            </Button>
          </>
        }
      />
      <ErrorBanner message={error} />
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
        {busy ? '正在更新门店安排…' : notice}
      </p>
      {loading && sites.length === 0 ? (
        <p role="status" className="fw-state">
          <LoaderCircle className="animate-spin" aria-hidden="true" />
          正在加载门店安排…
        </p>
      ) : (
        <>
          <div className="fw-site-schedules__batch">
            <p
              className="fw-site-schedules__selected"
              data-active={selectedIds.length ? true : undefined}
            >
              <ListChecks aria-hidden="true" />
              <span>
                已选择 {selectedIds.length} 家门店。先勾选下方门店，再批量设置。
              </span>
            </p>
            <fieldset
              disabled={busy || !selectedIds.length}
              className="fw-site-schedules__forms"
            >
              <form
                className="fw-config-form fw-site-schedules__assign"
                aria-label="批量选用方案"
                onSubmit={(event) => {
                  event.preventDefault();
                  void assign();
                }}
              >
                <label className="fw-config-form__field">
                  选用方案
                  <select
                    className="fw-input"
                    value={scheduleId}
                    onChange={(event) => setScheduleId(event.target.value)}
                  >
                    <option value="">不选用方案</option>
                    {schedules.map((schedule) => (
                      <option key={schedule.id} value={schedule.id}>
                        {schedule.name}
                      </option>
                    ))}
                  </select>
                </label>
                <Button
                  type="submit"
                  aria-busy={busyAction === 'assign' || undefined}
                >
                  {busyAction === 'assign' && (
                    <LoaderCircle className="animate-spin" aria-hidden="true" />
                  )}
                  应用方案
                </Button>
                {!schedules.length && (
                  <p className="fw-config-help" data-tone="warning">
                    暂无方案，请先到「日程方案」页创建。
                  </p>
                )}
              </form>
              <form
                className="fw-config-form fw-site-schedules__skips"
                aria-label="批量添加跳过日期"
                onSubmit={(event) => {
                  event.preventDefault();
                  void addSkips();
                }}
              >
                <label className="fw-config-form__field">
                  跳过开始日期
                  <input
                    type="date"
                    required
                    className="fw-input"
                    value={startsOn}
                    onChange={(event) => setStartsOn(event.target.value)}
                  />
                </label>
                <label className="fw-config-form__field">
                  跳过结束日期
                  <input
                    type="date"
                    required
                    min={startsOn || undefined}
                    className="fw-input"
                    value={endsOn}
                    onChange={(event) => setEndsOn(event.target.value)}
                  />
                </label>
                <label className="fw-config-form__field fw-site-schedules__note">
                  跳过备注（可选）
                  <input
                    className="fw-input"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                  />
                </label>
                <Button
                  type="submit"
                  aria-busy={busyAction === 'skips' || undefined}
                >
                  {busyAction === 'skips' && (
                    <LoaderCircle className="animate-spin" aria-hidden="true" />
                  )}
                  添加跳过日期
                </Button>
                <p className="fw-config-help">
                  日期含起止两天，可只选一天；重叠区间会分别保留。
                </p>
              </form>
            </fieldset>
          </div>
          {!sites.length ? (
            <p className="fw-state">暂无门店，请先到「门店」页创建。</p>
          ) : (
            <SiteSchedulesTable
              sites={sites}
              selectedIds={selectedIds}
              setSelectedIds={setSelectedIds}
              busy={busy}
              setError={setError}
              setDeleting={setDeleting}
            />
          )}
        </>
      )}
      <ConfirmDeleteDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="删除跳过区间"
        description={
          deleting
            ? `确定删除「${deleting.siteName}」的 ${deleting.startsOn} 至 ${deleting.endsOn} 跳过区间吗？`
            : ''
        }
        busy={busy}
        error={error}
        onConfirm={removeSkip}
      />
    </section>
  );
}
