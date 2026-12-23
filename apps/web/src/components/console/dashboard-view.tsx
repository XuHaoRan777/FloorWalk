import { useEffect, useState } from 'react';
import {
  ChartNoAxesCombined,
  CircleCheckBig,
  ClipboardCheck,
  Clock3,
  LayoutDashboard,
  LoaderCircle,
  RotateCcw,
  ScanLine,
} from 'lucide-react';
import type {
  DashboardPeriod,
  DashboardPeriodResponse,
  SelfCheckStatsResponse,
} from '@libs/shared';
import {
  getDashboard,
  getPeriodDashboard,
  getSelfCheckStats,
  type DashboardSite,
} from '@/lib/api';
import { Button } from '@/components/ui/button';
import { ErrorBanner } from './error-banner';
import { getErrorMessage } from './helpers';
import { DashboardTrend } from './dashboard-trend';
import { DashboardSiteTable } from './dashboard-site-table';
import { EmptyIllustration } from './empty-illustration';
import { PageHeader } from './page-header';
import { Segmented } from './segmented';
import { percentage, scoreLabel } from './dashboard-format';

type Dimension = 'site' | 'manager' | 'date';

const dimensions: Array<{ value: Dimension; label: string }> = [
  { value: 'site', label: '门店' },
  { value: 'manager', label: '店长排行榜' },
  { value: 'date', label: '日期趋势' },
];

type DashboardData = {
  summary: DashboardPeriodResponse;
  siteChecks: Record<string, SelfCheckStatsResponse>;
  managerChecks: Record<string, SelfCheckStatsResponse>;
  latestSites: Record<string, DashboardSite>;
  accuracy: number | null;
  accuracySampleCount: number;
};

export function DashboardView({
  onQueue,
}: {
  onQueue: (site?: { id: string; name: string }) => void;
}) {
  const [period, setPeriod] = useState<DashboardPeriod>('week');
  const [dimension, setDimension] = useState<Dimension>('site');
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    async function load() {
      try {
        const [summary, latestSites] = await Promise.all([
          getPeriodDashboard(period),
          getDashboard(),
        ]);
        const range = { from: summary.from, to: summary.to };
        const [sites, managers] = await Promise.all([
          Promise.all(
            summary.sites.map(
              async ({ site }) =>
                [
                  site.id,
                  await getSelfCheckStats({
                    scope: 'site',
                    id: site.id,
                    ...range,
                  }),
                ] as const,
            ),
          ),
          Promise.all(
            summary.managers.map(
              async (manager) =>
                [
                  manager.id,
                  await getSelfCheckStats({
                    scope: 'manager',
                    id: manager.id,
                    ...range,
                  }),
                ] as const,
            ),
          ),
        ]);
        const counts = sites.reduce(
          (total, [, stats]) => ({
            samples: total.samples + stats.sampleCount,
            matching: total.matching + stats.matchingCount,
          }),
          { samples: 0, matching: 0 },
        );
        if (active)
          setData({
            summary,
            siteChecks: Object.fromEntries(sites),
            managerChecks: Object.fromEntries(managers),
            latestSites: Object.fromEntries(
              latestSites.map((entry) => [entry.site.id, entry]),
            ),
            accuracy: counts.samples ? counts.matching / counts.samples : null,
            accuracySampleCount: counts.samples,
          });
      } catch (reason) {
        if (active) setError(getErrorMessage(reason));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [period, revision]);
  const periodLabel = period === 'week' ? '本周' : '本月';
  // 同周期刷新保留已有内容；换周期时旧数据属于另一范围，不拿来冒充新结果。
  const current = data && data.summary.period === period ? data : null;
  const refreshing = loading && current !== null;
  return (
    <div className="fw-board" aria-busy={loading || undefined}>
      <PageHeader
        title="总部看板"
        description="门店巡检概况"
        filters={
          <>
            <div role="group" aria-label="统计周期" className="fw-board-period">
              {(['week', 'month'] as const).map((value) => (
                <Button
                  key={value}
                  size="sm"
                  variant="outline"
                  aria-pressed={period === value}
                  onClick={() => setPeriod(value)}
                >
                  {value === 'week' ? '本周' : '本月'}
                </Button>
              ))}
            </div>
            {!error && current && (
              <p className="fw-board__range">
                {current.summary.from} 至 {current.summary.to} ·{' '}
                {current.summary.timezone}
              </p>
            )}
          </>
        }
        actions={
          <>
            {refreshing && (
              <span className="fw-board__refreshing" role="status">
                <LoaderCircle className="animate-spin" aria-hidden="true" />
                正在加载看板…
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => setRevision((value) => value + 1)}
            >
              <RotateCcw aria-hidden="true" />
              刷新看板
            </Button>
            <Button size="sm" onClick={() => onQueue()}>
              <ClipboardCheck aria-hidden="true" />
              审核队列
            </Button>
          </>
        }
      />
      <ErrorBanner message={error} />
      {loading && !current ? (
        <p className="fw-state" role="status">
          <LoaderCircle className="animate-spin" aria-hidden="true" />
          正在加载看板…
        </p>
      ) : error || !current ? null : current.summary.overall.expected === 0 ? (
        <>
          <div className="fw-state fw-state--illustrated">
            <EmptyIllustration name="today" />
            <LayoutDashboard aria-hidden="true" />
            <p>{periodLabel}暂无数据</p>
          </div>
          <DashboardSiteTable
            sites={current.summary.sites}
            checks={current.siteChecks}
            latestSites={current.latestSites}
            showMetrics={false}
            onSelectSite={onQueue}
          />
        </>
      ) : (
        <>
          <dl aria-label="看板指标" className="fw-board-metrics">
            {(
              [
                {
                  label: '完成率',
                  value: percentage(current.summary.overall.completionRate),
                  detail: `${current.summary.overall.completed} / ${current.summary.overall.expected} 项按时交齐`,
                  icon: CircleCheckBig,
                  tone: 'success',
                  alert: false,
                },
                {
                  label: '逾期任务',
                  value: String(current.summary.overall.overdue),
                  detail: '本周期已过截止时间',
                  icon: Clock3,
                  tone: 'warning',
                  alert: current.summary.overall.overdue > 0,
                },
                {
                  label: '自检准确率',
                  value: percentage(current.accuracy),
                  detail: `${current.accuracySampleCount} 个判定样本`,
                  icon: ScanLine,
                  tone: 'primary',
                  alert: false,
                },
                {
                  label: '平均分',
                  value: scoreLabel(current.summary.overall.averageScore),
                  detail: '仅计已判定任务',
                  icon: ChartNoAxesCombined,
                  tone: 'primary',
                  alert: false,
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
          <p className="fw-board__summary">
            {periodLabel}应完成 {current.summary.overall.expected}{' '}
            项任务，截止前交齐 {current.summary.overall.completed}{' '}
            项。应完成数为本期已生成的任务；平均分仅计已判定任务。无样本以「—」显示。
          </p>
          <div className="fw-board__dimensions">
            <Segmented
              ariaLabel="统计维度"
              items={dimensions}
              value={dimension}
              onChange={(value) => setDimension(value as Dimension)}
            />
          </div>
          {dimension === 'site' ? (
            <DashboardSiteTable
              sites={current.summary.sites}
              checks={current.siteChecks}
              latestSites={current.latestSites}
              showMetrics
              onSelectSite={onQueue}
            />
          ) : dimension === 'manager' ? (
            <section aria-label="店长排行榜" className="fw-board-table">
              <p className="fw-board-table__note">
                按提交条目数排序。提交数和通过率按当前上传人统计，通过率只计已判定条目；自检准确率归首次上传人。
              </p>
              {current.summary.managers.length === 0 ? (
                <p className="fw-board-table__empty">
                  {periodLabel}暂无店长提交
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="fw-data-table min-w-[32rem]">
                    <thead>
                      <tr>
                        <th>排名</th>
                        <th>店长</th>
                        <th className="text-right">提交条目数</th>
                        <th className="text-right">通过率</th>
                        <th className="text-right">自检准确率</th>
                      </tr>
                    </thead>
                    <tbody>
                      {current.summary.managers.map((manager, index) => (
                        <tr key={manager.id}>
                          <td className="tabular-nums text-muted-foreground">
                            {index + 1}
                          </td>
                          <td className="font-medium">{manager.displayName}</td>
                          <td className="text-right tabular-nums">
                            {manager.submittedItems}
                          </td>
                          <td className="text-right tabular-nums">
                            {percentage(manager.passRate)}
                          </td>
                          <td className="text-right tabular-nums">
                            {percentage(
                              current.managerChecks[manager.id]?.accuracy ??
                                null,
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : (
            <DashboardTrend dates={current.summary.dates} />
          )}
        </>
      )}
    </div>
  );
}
