import type { DashboardPeriodResponse } from '@libs/shared';
import { Fragment } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { MobileText } from '../manager-ui';
import { percentage, scoreLabel } from './dashboard-format';
import tokens from '../../../mobile-tokens.json';

export function DashboardTrend({
  dates,
}: {
  dates: DashboardPeriodResponse['dates'];
}) {
  const x = (index: number) =>
    16 + (index * 288) / Math.max(dates.length - 1, 1);
  const y = (value: number) => 136 - value * 1.2;
  const series = [
    {
      color: tokens.mobile.primary,
      value: (day: (typeof dates)[number]) =>
        day.metrics.completionRate === null
          ? null
          : day.metrics.completionRate * 100,
    },
    {
      color: tokens.mobile.mutedForeground,
      value: (day: (typeof dates)[number]) => day.metrics.averageScore,
    },
  ];

  return (
    <View style={styles.card} testID="admin-dashboard-dates">
      <MobileText role="fixed" size="lg" style={textStyles.title}>
        每日完成率与平均分趋势
      </MobileText>
      <MobileText size="xs" tone="muted">
        完成率与平均分按 0–100 展示，具体数值见下方。
      </MobileText>
      <Svg
        accessibilityLabel="每日完成率与平均分折线图"
        accessibilityRole="image"
        height={150}
        viewBox="0 0 320 150"
        width="100%"
      >
        {[0, 25, 50, 75, 100].map((value) => (
          <Line
            key={value}
            x1={16}
            x2={304}
            y1={y(value)}
            y2={y(value)}
            stroke={tokens.mobile.border}
            strokeOpacity={0.6}
          />
        ))}
        {series.map((entry, seriesIndex) =>
          dates.map((day, index) => {
            const value = entry.value(day);
            const previous = index > 0 ? entry.value(dates[index - 1]) : null;
            return value === null ? null : (
              <Fragment key={`${seriesIndex}-${day.date}`}>
                {previous !== null ? (
                  <Line
                    x1={x(index - 1)}
                    y1={y(previous)}
                    x2={x(index)}
                    y2={y(value)}
                    stroke={entry.color}
                    strokeWidth={2}
                  />
                ) : null}
                <Circle cx={x(index)} cy={y(value)} r={3} fill={entry.color} />
              </Fragment>
            );
          }),
        )}
      </Svg>
      <MobileText size="xs" tone="muted">
        完成率 · 主色 · 平均分 · 灰色
      </MobileText>
      {dates.map(({ date, metrics }) => (
        <View key={date} style={styles.dateRow} testID={`date-${date}`}>
          <MobileText role="number" size="sm" style={textStyles.date}>
            {date}
          </MobileText>
          <MobileText role="number" size="xs" tone="muted">
            {`已完成/应完成 ${metrics.completed}/${metrics.expected}`}
          </MobileText>
          <MobileText
            role="number"
            size="xs"
            tone={metrics.overdue ? 'danger' : 'muted'}
          >
            {`完成率 ${percentage(metrics.completionRate)} · 逾期 ${metrics.overdue}`}
          </MobileText>
          <MobileText role="number" size="xs" tone="muted">
            {`平均分 ${scoreLabel(metrics.averageScore)}`}
          </MobileText>
        </View>
      ))}
    </View>
  );
}

// 趋势卡：外观同看板门店卡（列表卡片 178:165：白底、1 px 浅描边、圆角 10、内边距 12、无阴影）；
// 标题 16/500 文楷，日期明细行以浅分隔线隔开。平均分线仍用次级灰（图例文字写明「灰色」，改色留待定）。
const styles = {
  card: {
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    gap: tokens.mobileSpace.sm,
    padding: tokens.mobileSpace.md,
  },
  dateRow: {
    borderTopColor: tokens.mobile.border,
    borderTopWidth: 1,
    gap: 2,
    paddingTop: tokens.mobileSpace.sm,
  },
} satisfies Record<string, ViewStyle>;

const textStyles = {
  title: { fontWeight: '500' },
  date: { fontWeight: '500' },
} satisfies Record<string, TextStyle>;
