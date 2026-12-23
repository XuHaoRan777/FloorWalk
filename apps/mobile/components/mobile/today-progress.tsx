import type { InspectorTodayTask } from '@libs/shared';
import { useWindowDimensions, View } from 'react-native';
import { MobileStatusTag } from './mobile-status-tag';
import { MobileProgressBar } from './mobile-progress-bar';
import tokens from '../../mobile-tokens.json';
import { todayStyles } from './today-screen.styles';

const segmentColor = (status: InspectorTodayTask['status']) =>
  status === 'submitted'
    ? tokens.mobile.success
    : status === 'in_progress'
      ? tokens.mobile.primary
      : status === 'overdue'
        ? tokens.mobile.danger
        : tokens.mobile.disabled;

// 首片帧 509:793：汇总标签行（默认变体、无描边、间隙 20）在进度条上方；
// 「今日进度」小标题与 n/n 已由页头大数字替代，这里不再渲染。
export function TodayProgress({ tasks }: { tasks: InspectorTodayTask[] }) {
  // 帧汇总胶囊间隙约 20（390 内容 350 放得下 265+3×20）；360 内容 320 收到 12 保证一行。
  const { width } = useWindowDimensions();
  const summaryGap = width >= 390 ? tokens.mobileSpace.xl : tokens.mobileSpace.md;
  const completed = tasks.filter((task) => task.status === 'submitted').length;
  const inProgress = tasks.filter(
    (task) => task.status === 'in_progress',
  ).length;
  const overdue = tasks.filter((task) => task.status === 'overdue').length;
  const notStarted = tasks.filter(
    (task) => task.status === 'not_started',
  ).length;
  const summary = [
    ['completed', '已完成', completed],
    ['in_progress', '进行中', inProgress],
    ['overdue', '逾期', overdue],
    ['not_started', '未开始', notStarted],
  ] as const;

  return (
    <View
      accessibilityLabel={`今日任务已完成 ${completed} 项，进行中 ${inProgress} 项，逾期 ${overdue} 项，未开始 ${notStarted} 项`}
      style={todayStyles.progress}
      testID="today-progress"
    >
      <View style={[todayStyles.progressSummary, { gap: summaryGap }]}>
        {summary.map(([status, label, count]) => (
          <MobileStatusTag
            key={status}
            status={status}
            variant="summary"
            label={`${label} ${count}`}
          />
        ))}
      </View>
      <MobileProgressBar colors={tasks.map((task) => segmentColor(task.status))} />
    </View>
  );
}
