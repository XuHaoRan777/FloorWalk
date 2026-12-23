import { Button } from '@/components/ui/button';
import type { AdminSiteSchedule } from '@libs/shared';
import { StatusTag } from './status-tag';

export type SkipToDelete = AdminSiteSchedule['skippedRanges'][number] & {
  siteName: string;
};

/** 门店日程安排的门店表：全选、每行勾选、所选方案与跳过区间（含删除入口）。 */
export function SiteSchedulesTable({
  sites,
  selectedIds,
  setSelectedIds,
  busy,
  setError,
  setDeleting,
}: {
  sites: AdminSiteSchedule[];
  selectedIds: string[];
  setSelectedIds: (update: string[] | ((all: string[]) => string[])) => void;
  busy: boolean;
  setError: (message: string) => void;
  setDeleting: (target: SkipToDelete) => void;
}) {
  return (
    <div className="fw-board-table fw-config-table">
      <div className="overflow-x-auto">
        <table className="fw-data-table fw-site-schedules__table">
          <caption className="sr-only">门店与日程安排</caption>
          <thead>
            <tr>
              <th className="fw-site-schedules__check">
                <input
                  type="checkbox"
                  aria-label="选择全部门店"
                  disabled={busy}
                  checked={
                    sites.length > 0 && selectedIds.length === sites.length
                  }
                  onChange={(event) =>
                    setSelectedIds(
                      event.target.checked
                        ? sites.map((site) => site.siteId)
                        : [],
                    )
                  }
                />
              </th>
              <th>门店</th>
              <th>所选方案</th>
              <th>跳过区间</th>
            </tr>
          </thead>
          <tbody>
            {sites.map((site) => (
              <tr
                key={site.siteId}
                data-selected={selectedIds.includes(site.siteId) || undefined}
                data-inactive={site.active ? undefined : true}
              >
                <td className="fw-site-schedules__check">
                  <input
                    type="checkbox"
                    aria-label={`选择门店 ${site.siteCode}`}
                    disabled={busy}
                    checked={selectedIds.includes(site.siteId)}
                    onChange={(event) =>
                      setSelectedIds((all) =>
                        event.target.checked
                          ? [...all, site.siteId]
                          : all.filter((id) => id !== site.siteId),
                      )
                    }
                  />
                </td>
                <td className="fw-config-table__wrap">
                  <span className="fw-config-table__name">{site.siteName}</span>
                  <span className="fw-site-schedules__code">
                    <span className="fw-config-table__code">
                      {site.siteCode}
                    </span>
                    {!site.active && (
                      <>
                        {' · '}
                        <StatusTag tone="danger">已停用</StatusTag>
                      </>
                    )}
                  </span>
                </td>
                <td className="fw-config-table__wrap">
                  {site.scheduleName ?? (
                    <span className="fw-board-table__none">未选用方案</span>
                  )}
                </td>
                <td className="fw-site-schedules__ranges">
                  {!site.skippedRanges.length ? (
                    <span className="fw-board-table__none">无跳过区间</span>
                  ) : (
                    <ul>
                      {site.skippedRanges.map((range) => (
                        <li key={range.id}>
                          <div>
                            <span className="fw-site-schedules__range">
                              {range.startsOn} 至 {range.endsOn}
                            </span>
                            {range.note && (
                              <p className="fw-site-schedules__range-note">
                                {range.note}
                              </p>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            aria-label={`删除 ${site.siteCode} 的跳过区间 ${range.startsOn} 至 ${range.endsOn}`}
                            onClick={() => {
                              setError('');
                              setDeleting({
                                ...range,
                                siteName: site.siteName,
                              });
                            }}
                          >
                            删除
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
