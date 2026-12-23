import type {
  DashboardPeriodResponse,
  SelfCheckStatsResponse,
} from '@libs/shared';
import type { DashboardSite } from '@/lib/api';
import { percentage, scoreLabel } from './dashboard-format';
import { InspectionStatusTag, StatusTag } from './status-tag';

export function DashboardSiteTable({
  sites,
  checks,
  latestSites,
  showMetrics,
  onSelectSite,
}: {
  sites: DashboardPeriodResponse['sites'];
  checks: Record<string, SelfCheckStatsResponse>;
  latestSites: Record<string, DashboardSite>;
  showMetrics: boolean;
  onSelectSite: (site: { id: string; name: string }) => void;
}) {
  if (sites.length === 0) return null;
  return (
    <section aria-label="门店统计" className="fw-board-table">
      <div className="overflow-x-auto">
        <table className="fw-data-table min-w-[38rem]">
          <thead>
            <tr>
              <th>门店</th>
              {showMetrics && (
                <>
                  <th className="text-right">完成率</th>
                  <th className="text-right">逾期</th>
                  <th className="text-right">自检准确率</th>
                  <th className="text-right">平均分</th>
                </>
              )}
              <th className="text-right">最近分数</th>
              <th>最近判定</th>
            </tr>
          </thead>
          <tbody>
            {sites.map(({ site, metrics }) => {
              const latest = latestSites[site.id];
              return (
                <tr
                  key={site.id}
                  tabIndex={0}
                  aria-label={`门店 ${site.name}，进入审核队列`}
                  className="fw-dashboard-site-row"
                  onClick={() => onSelectSite({ id: site.id, name: site.name })}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    onSelectSite({ id: site.id, name: site.name });
                  }}
                >
                  <td>
                    <span className="fw-board-site">
                      <span className="fw-board-site__name">{site.name}</span>
                      <span className="fw-board-site__code">{site.code}</span>
                      {!site.active && (
                        <StatusTag tone="danger">已停用</StatusTag>
                      )}
                    </span>
                  </td>
                  {showMetrics && (
                    <>
                      <td className="text-right tabular-nums">
                        {percentage(metrics.completionRate)}
                        <span className="fw-board-table__aside">
                          {metrics.completed}/{metrics.expected}
                        </span>
                      </td>
                      <td className="text-right tabular-nums">
                        {metrics.overdue}
                      </td>
                      <td className="text-right tabular-nums">
                        {percentage(checks[site.id]?.accuracy ?? null)}
                      </td>
                      <td className="text-right tabular-nums">
                        {scoreLabel(metrics.averageScore)}
                      </td>
                    </>
                  )}
                  <td className="text-right tabular-nums">
                    {latest?.latestScore == null ? (
                      <span className="fw-board-table__none">暂无</span>
                    ) : (
                      scoreLabel(latest.latestScore)
                    )}
                  </td>
                  <td>
                    {latest?.latestStatus ? (
                      <InspectionStatusTag status={latest.latestStatus} />
                    ) : (
                      <span className="fw-board-table__none">暂无记录</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
