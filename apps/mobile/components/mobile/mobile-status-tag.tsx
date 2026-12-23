import { View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import {
  AlertTriangle,
  CalendarDays,
  Check,
  Clock3,
  CornerUpLeft,
  RefreshCw,
  X,
} from 'lucide-react-native';
import tokens from '../../mobile-tokens.json';
import { MobileText, toneColors } from './manager-ui';
import type { MobileTextTone } from './manager-ui';

export type MobileStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'passed'
  | 'submitted'
  | 'rework'
  | 'overdue'
  | 'failed'
  | 'change'
  | 'not_started'
  | 'disabled';

const tagLabel = { fontWeight: '700' } satisfies TextStyle;

const statusDefinitions = {
  pending: {
    label: '待审',
    tone: 'primary',
    background: tokens.mobile.primaryTint,
    Icon: Clock3,
  },
  in_progress: {
    label: '进行中',
    tone: 'primary',
    background: tokens.mobile.primaryTint,
    Icon: Clock3,
  },
  completed: {
    label: '已完成',
    tone: 'success',
    background: tokens.mobile.successTint,
    Icon: Check,
  },
  passed: {
    label: '通过',
    tone: 'success',
    background: tokens.mobile.successTint,
    Icon: Check,
  },
  submitted: {
    label: '已提交',
    tone: 'success',
    background: tokens.mobile.successTint,
    Icon: Check,
  },
  rework: {
    label: '打回',
    tone: 'warning',
    background: tokens.mobile.warningTint,
    Icon: CornerUpLeft,
  },
  overdue: {
    label: '逾期',
    tone: 'danger',
    background: tokens.mobile.dangerTint,
    Icon: AlertTriangle,
  },
  failed: {
    label: '不合格',
    tone: 'danger',
    background: tokens.mobile.dangerTint,
    Icon: X,
  },
  change: {
    label: '已改判',
    tone: 'change',
    background: tokens.mobile.changeTint,
    Icon: RefreshCw,
  },
  not_started: {
    label: '未开始',
    tone: 'disabled',
    background: tokens.mobile.disabledBackground,
    Icon: CalendarDays,
  },
  disabled: {
    label: '暂不可用',
    tone: 'disabled',
    background: tokens.mobile.disabledBackground,
    Icon: CalendarDays,
  },
} as const satisfies Record<
  MobileStatus,
  {
    label: string;
    tone: MobileTextTone;
    background: string;
    Icon: typeof Check;
  }
>;

export function MobileStatusTag({
  status,
  label,
  variant = 'default',
  style,
  accessibilityLabel,
}: {
  status: MobileStatus;
  label?: string;
  variant?: 'default' | 'plain' | 'compact' | 'summary';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const definition = statusDefinitions[status];
  const Icon = definition.Icon;
  const summaryWidth = status === 'overdue' ? 61 : 72;

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.statusTag,
        variant === 'compact' && styles.compactStatusTag,
        variant === 'summary' && [styles.summaryStatusTag, { width: summaryWidth }],
        { backgroundColor: definition.background },
        style,
      ]}
    >
      {variant === 'default' || variant === 'summary' ? (
        <Icon color={toneColors[definition.tone]} size={14} strokeWidth={2} />
      ) : null}
      <MobileText
        role="fixed"
        size="xs"
        tone={definition.tone}
        style={tagLabel}
        numberOfLines={variant === 'summary' ? 1 : undefined}
      >
        {label ?? definition.label}
      </MobileText>
    </View>
  );
}

const styles = {
  // 稿「状态标签」组件集 170:10：28 高、左右 8、间隙 6、圆角 6、图标 14、11px Bold。
  statusTag: {
    alignItems: 'center',
    borderRadius: 6,
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    minHeight: 28,
    paddingHorizontal: tokens.mobileSpace.sm,
  },
  // 稿的三种标签形态：170:10 带图标 28 高；173:5 行内纯文字 28 高（49 宽）；
  // 559:20 的状态底 559:24 是 70x24、圆角 6、文字居中、无图标。
  compactStatusTag: {
    minHeight: 24,
    minWidth: 70,
  },
  // 首片帧汇总胶囊（509:834 等）：高 28、图标 14、左内边距 8、图文间距 6，文字单行。
  summaryStatusTag: {
    gap: 6,
    justifyContent: 'flex-start',
    paddingLeft: 8,
    paddingRight: 0,
  },
} satisfies Record<string, ViewStyle>;
