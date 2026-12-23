import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { BarChart3 } from 'lucide-react-native';
import type {
  DashboardPeriod,
  DashboardPeriodResponse,
  DashboardSitesResponse,
  SelfCheckStatsResponse,
} from '@libs/shared';
import {
  getDashboardSites,
  getPeriodDashboard,
  getSelfCheckStats,
} from '../../../lib/api/dashboard';
import { MobileBackRow } from '../mobile-back-row';
import { MobileEmptyState } from '../mobile-empty-state';
import { MobileListCard } from '../mobile-list-card';
import { MobileSegmented, type MobileSegment } from '../mobile-segmented';
import { MobileStatusTag } from '../mobile-status-tag';
import { MobileText } from '../manager-ui';
import { AdminPage } from './admin-ui';
import { DashboardTrend } from './dashboard-trend';
import { percentage, scoreLabel } from './dashboard-format';
import { useAdminResource } from './use-admin-data';
import { useAdminFocus } from './use-admin-focus';
import tokens from '../../../mobile-tokens.json';

type DashboardData = {
  summary: DashboardPeriodResponse;
  siteChecks: Record<string, SelfCheckStatsResponse>;
  managerChecks: Record<string, SelfCheckStatsResponse>;
  latestSites: Record<string, DashboardSitesResponse[number]>;
  accuracy: number | null;
};

async function loadDashboard(period: DashboardPeriod): Promise<DashboardData> {
  const [summary, latestSites] = await Promise.all([
    getPeriodDashboard(period),
    getDashboardSites(),
  ]);
  const range = { from: summary.from, to: summary.to };
  const [sites, managers] = await Promise.all([
    Promise.all(
      summary.sites.map(
        async ({ site }) =>
          [
            site.id,
            await getSelfCheckStats({ scope: 'site', id: site.id, ...range }),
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
  return {
    summary,
    siteChecks: Object.fromEntries(sites),
    managerChecks: Object.fromEntries(managers),
    latestSites: Object.fromEntries(
      latestSites.map((entry) => [entry.site.id, entry]),
    ),
    accuracy: counts.samples ? counts.matching / counts.samples : null,
  };
}

const statusLabels = {
  draft: '草稿',
  submitted: '待审核',
  in_review: '审核中',
  passed: '已通过',
  rework: '已打回',
  failed: '不合格',
} as const;

const periodSegments: MobileSegment<DashboardPeriod>[] = [
  { value: 'week', label: '本周' },
  { value: 'month', label: '本月' },
];

const dimensionSegments: MobileSegment<'site' | 'manager' | 'date'>[] = [
  { value: 'site', label: '门店' },
  { value: 'manager', label: '店长' },
  { value: 'date', label: '日期趋势' },
];

function SectionHeading({ title, meta }: { title: string; meta?: string }) {
  return (
    <View style={styles.sectionHeading}>
      <MobileText role="fixed" size="lg" style={textStyles.sectionTitle}>
        {title}
      </MobileText>
      {meta ? (
        <MobileText role="number" size="sm" tone="muted">
          {meta}
        </MobileText>
      ) : null}
    </View>
  );
}

function Sites({
  data,
  showMetrics,
}: {
  data: DashboardData;
  showMetrics: boolean;
}) {
  return (
    <View style={styles.section} testID="admin-dashboard-sites">
      <SectionHeading
        title="门店统计"
        meta={
          data.summary.sites.length
            ? `${data.summary.sites.length} 家门店`
            : undefined
        }
      />
      {data.summary.sites.length === 0 ? (
        <MobileText size="sm" tone="muted">
          暂无门店
        </MobileText>
      ) : null}
      {data.summary.sites.map(({ site, metrics }) => {
        const latest = data.latestSites[site.id];
        return (
          <MobileListCard
            key={site.id}
            subtitle={site.code}
            testID={`site-${site.id}`}
            title={site.name}
            trailing={
              site.active ? null : (
                <MobileStatusTag status="disabled" label="已停用" />
              )
            }
          >
            {showMetrics ? (
              <View style={styles.cardDetails}>
                <MobileText role="number" size="sm">
                  {`完成率 ${percentage(metrics.completionRate)} · ${metrics.completed}/${metrics.expected}`}
                </MobileText>
                <MobileText
                  role="number"
                  size="sm"
                  tone={metrics.overdue ? 'danger' : 'foreground'}
                >
                  {`逾期 ${metrics.overdue} · 自检准确率 ${percentage(data.siteChecks[site.id]?.accuracy ?? null)}`}
                </MobileText>
                <MobileText role="number" size="sm">
                  {`平均分 ${scoreLabel(metrics.averageScore)}`}
                </MobileText>
              </View>
            ) : null}
            <MobileText
              role="fixed"
              size="xs"
              style={showMetrics ? styles.cardFooter : undefined}
              tone="muted"
            >
              {`最近分数 ${latest?.latestScore == null ? '暂无' : scoreLabel(latest.latestScore)} · 最近判定 ${latest?.latestStatus ? statusLabels[latest.latestStatus] : '暂无记录'}`}
            </MobileText>
          </MobileListCard>
        );
      })}
    </View>
  );
}

function Managers({ data, label }: { data: DashboardData; label: string }) {
  return (
    <View style={styles.section} testID="admin-dashboard-managers">
      <SectionHeading
        title="店长排行榜"
        meta={
          data.summary.managers.length
            ? `${data.summary.managers.length} 位店长`
            : undefined
        }
      />
      <MobileText size="xs" tone="muted">
        按提交条目数排序；通过率计已判定条目，自检准确率归首次上传人。
      </MobileText>
      {data.summary.managers.length === 0 ? (
        <MobileText size="sm" tone="muted">
          {`${label}暂无店长提交`}
        </MobileText>
      ) : null}
      {data.summary.managers.map((manager, index) => (
        <MobileListCard
          key={manager.id}
          testID={`manager-${manager.id}`}
          title={`${index + 1}. ${manager.displayName}`}
        >
          <View style={styles.cardDetails}>
            <MobileText role="number" size="sm">
              {`提交条目数 ${manager.submittedItems}`}
            </MobileText>
            <MobileText role="number" size="sm">
              {`通过率 ${percentage(manager.passRate)}`}
            </MobileText>
            <MobileText role="number" size="sm">
              {`自检准确率 ${percentage(data.managerChecks[manager.id]?.accuracy ?? null)}`}
            </MobileText>
          </View>
        </MobileListCard>
      ))}
    </View>
  );
}

export function AdminDashboardScreen() {
  const router = useRouter();
  const [period, setPeriod] = useState<DashboardPeriod>('week');
  const [dimension, setDimension] = useState<'site' | 'manager' | 'date'>(
    'site',
  );
  const fetcher = useCallback(() => loadDashboard(period), [period]);
  const resource = useAdminResource(fetcher, null as DashboardData | null);
  useAdminFocus(resource.load, true);
  const data =
    resource.data?.summary.period === period && !resource.error
      ? resource.data
      : null;
  const label = period === 'week' ? '本周' : '本月';
  const metrics = data
    ? [
        {
          label: '完成率',
          value: percentage(data.summary.overall.completionRate),
          danger: false,
        },
        {
          label: '逾期任务',
          value: String(data.summary.overall.overdue),
          danger: data.summary.overall.overdue > 0,
        },
      ]
    : [];

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/admin/today');
  }

  // FW-053 裁决 #3：看板是从今日页入口推入的隐藏 Tab，按二级页顶栏（返回行在上、标题在下，无品牌行，同审核详情）；
  // 周期范围作标题下的摘要行。底栏与铃铛归 T04，不动。
  const header = (
    <View style={styles.header}>
      <MobileBackRow accessibilityLabel="返回" label="返回" onPress={goBack} />
      <MobileText
        accessibilityRole="header"
        role="title"
        size="xl"
        style={textStyles.title}
      >
        总部看板
      </MobileText>
      {data ? (
        <MobileText role="number" size="xs" tone="muted">
          {`${data.summary.from} 至 ${data.summary.to} · ${data.summary.timezone}`}
        </MobileText>
      ) : null}
    </View>
  );

  return (
    <AdminPage
      title="总部看板"
      header={header}
      loading={resource.loading}
      error={resource.error}
      visual="route"
      onRefresh={() => void resource.load()}
    >
      <MobileSegmented
        accessibilityLabel="统计周期"
        onChange={setPeriod}
        segments={periodSegments}
        value={period}
      />
      {data ? (
        data.summary.overall.expected === 0 ? (
          <>
            <MobileEmptyState
              title={`${label}暂无数据`}
              description="选择其他统计周期查看巡检汇总。"
              icon={<BarChart3 color={tokens.mobile.primary} size={28} />}
            />
            <Sites data={data} showMetrics={false} />
          </>
        ) : (
          <>
            <View style={styles.summary} testID="admin-dashboard-summary">
              <View style={styles.summaryCells}>
                {metrics.map(({ label: metricLabel, value, danger }, index) => (
                  <View
                    key={metricLabel}
                    style={[
                      styles.summaryCell,
                      index > 0 && styles.summaryDivider,
                    ]}
                  >
                    <MobileText
                      role="number"
                      size="2xl"
                      tone={danger ? 'danger' : 'foreground'}
                    >
                      {value}
                    </MobileText>
                    <MobileText role="fixed" size="xs" tone="muted">
                      {metricLabel}
                    </MobileText>
                  </View>
                ))}
              </View>
              <MobileText size="xs" style={styles.summaryNote} tone="muted">
                {`${label}应完成 ${data.summary.overall.expected} 项，截止前交齐 ${data.summary.overall.completed} 项；平均分仅计已判定任务，无样本显示 —。`}
              </MobileText>
            </View>
            <MobileSegmented
              accessibilityLabel="统计维度"
              onChange={setDimension}
              segments={dimensionSegments}
              value={dimension}
            />
            {dimension === 'site' ? <Sites data={data} showMetrics /> : null}
            {dimension === 'manager' ? (
              <Managers data={data} label={label} />
            ) : null}
            {dimension === 'date' ? (
              <DashboardTrend dates={data.summary.dates} />
            ) : null}
          </>
        )
      ) : null}
    </AdminPage>
  );
}

// 总部看板：二级页顶栏同审核详情；周期与维度用分段切换（T01 `MobileSegmented`，段名与按钮角色不变）；
// 汇总同今日门店汇总卡（白底描边、圆角 10，数字 24 文楷、标签 11 文楷，逾期有数时危险色），口径说明在卡内分隔线下；
// 门店、店长用列表卡片 178:165（标题 16/600 系统字体，停用为独立「已停用」标签），分区标题同今日门店（16/500，右侧计数）。
const styles = {
  header: { gap: tokens.mobileSpace.sm, paddingBottom: tokens.mobileSpace.xs },
  summary: {
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
  },
  summaryCells: {
    flexDirection: 'row',
    paddingVertical: tokens.mobileSpace.md,
  },
  summaryCell: { alignItems: 'center', flex: 1, gap: 2 },
  summaryDivider: {
    borderLeftColor: tokens.mobile.border,
    borderLeftWidth: 1,
  },
  summaryNote: {
    borderTopColor: tokens.mobile.border,
    borderTopWidth: 1,
    paddingHorizontal: tokens.mobileSpace.md,
    paddingVertical: tokens.mobileSpace.sm,
  },
  section: { gap: tokens.mobileSpace.sm },
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 32,
    paddingTop: tokens.mobileSpace.sm,
  },
  cardDetails: { gap: tokens.mobileSpace.xs },
  cardFooter: {
    borderTopColor: tokens.mobile.border,
    borderTopWidth: 1,
    paddingTop: tokens.mobileSpace.sm,
  },
} satisfies Record<string, ViewStyle | TextStyle>;

const textStyles = {
  title: { fontSize: 20, lineHeight: 25 },
  sectionTitle: { fontWeight: '500' },
} satisfies Record<string, TextStyle>;
