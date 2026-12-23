import type { AdminTodayTask } from '@libs/shared';
import { Pressable, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import tokens from '../../../mobile-tokens.json';
import { MobileText } from '../manager-ui';
import { MobileProgressBar } from '../mobile-progress-bar';
import { MobileStatusTag } from '../mobile-status-tag';
import { formatAdminTime } from './admin-today-format';

const taskStatusLabels: Record<AdminTodayTask['status'], string> = {
  not_started: '未开始',
  in_progress: '进行中',
  submitted: '已提交',
  overdue: '逾期',
};

const segmentColor = (task: AdminTodayTask) =>
  task.criticalFailure || task.status === 'overdue'
    ? tokens.mobile.danger
    : task.status === 'submitted'
      ? tokens.mobile.success
      : task.status === 'in_progress'
        ? tokens.mobile.primary
        : tokens.mobile.disabled;

function TaskStatus({ task }: { task: AdminTodayTask }) {
  if (task.criticalFailure || task.status === 'overdue') {
    return (
      <View style={styles.warnings} testID={`warning-${task.id}`}>
        {task.criticalFailure ? (
          <MobileStatusTag status="failed" label="严重项不合格" />
        ) : null}
        {task.status === 'overdue' ? (
          <MobileStatusTag status="overdue" label="任务逾期" />
        ) : null}
      </View>
    );
  }
  return (
    <MobileStatusTag
      status={task.status}
      label={taskStatusLabels[task.status]}
    />
  );
}

// 门店卡：列表卡片 178:165 的外观（白底、浅描边、圆角 10、内边距 12）；卡头门店名 16/600 系统字体，
// 完成/计划用文楷数字右对齐，下接等宽分段进度条（同今日待巡首片）。门店照片位没有接口字段，去掉。
// 卡内任务行：任务名为主行、模板名下一行（裁决 #4），店长与时窗·分数为次级行，状态标签右上。
export function AdminTodaySiteCard({
  site,
  tasks,
  timezone,
  managersByTaskId,
  onOpenTask,
}: {
  site: AdminTodayTask['site'];
  tasks: AdminTodayTask[];
  timezone: string;
  managersByTaskId: Map<string, string[]>;
  onOpenTask: (id: string) => void;
}) {
  const completed = tasks.filter((task) => task.status === 'submitted').length;
  const overdue = tasks.filter((task) => task.status === 'overdue').length;
  return (
    <View style={styles.card}>
      <View style={styles.cardHeading}>
        <View style={styles.siteName}>
          <MobileText
            numberOfLines={1}
            size="lg"
            style={[textStyles.siteName, { flexShrink: 1 }]}
          >
            {site.name}
          </MobileText>
          {site.active ? null : (
            <MobileStatusTag status="disabled" label="已停用" />
          )}
        </View>
        <MobileText role="number" size="2xl" style={textStyles.count}>
          {`${completed} / ${tasks.length}`}
        </MobileText>
      </View>
      <MobileText role="fixed" size="xs" tone={overdue ? 'danger' : 'muted'}>
        {`逾期 ${overdue} 项 · 今日完成 / 计划`}
      </MobileText>
      <MobileProgressBar colors={tasks.map(segmentColor)} />
      <View>
        {tasks.map((task) => {
          const managerNames = managersByTaskId.get(task.id) ?? [];
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`查看 ${site.name} ${task.templateName} 任务`}
              key={task.id}
              onPress={() => onOpenTask(task.id)}
              style={({ pressed }) => [
                styles.taskRow,
                pressed && styles.pressed,
              ]}
              testID={`today-task-${task.id}`}
            >
              <View style={styles.taskBody}>
                <MobileText
                  numberOfLines={2}
                  size="sm"
                  style={textStyles.taskName}
                >
                  {task.name}
                </MobileText>
                {task.templateName === task.name ? null : (
                  <MobileText numberOfLines={1} size="xs" tone="muted">
                    {task.templateName}
                  </MobileText>
                )}
                {managerNames.length ? (
                  <MobileText numberOfLines={1} size="xs" tone="muted">
                    {`店长 ${managerNames.join('、')}`}
                  </MobileText>
                ) : null}
                <MobileText
                  numberOfLines={1}
                  role="number"
                  size="xs"
                  tone="muted"
                >
                  {`${formatAdminTime(task.startsAt, timezone)}–${formatAdminTime(task.dueAt, timezone)} · ${task.score === null ? '—' : `${task.score} 分`}`}
                </MobileText>
              </View>
              <TaskStatus task={task} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = {
  card: {
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    gap: tokens.mobileSpace.sm,
    padding: tokens.mobileSpace.md,
  },
  cardHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    justifyContent: 'space-between',
  },
  siteName: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    minWidth: 0,
  },
  taskRow: {
    alignItems: 'flex-start',
    borderTopColor: tokens.mobile.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    minHeight: 60,
    paddingVertical: tokens.mobileSpace.sm,
  },
  pressed: { backgroundColor: tokens.mobile.pressedBackground },
  taskBody: { flex: 1, gap: 2, minWidth: 0 },
  warnings: {
    alignItems: 'flex-end',
    flexShrink: 0,
    gap: tokens.mobileSpace.xs,
  },
} satisfies Record<string, ViewStyle>;

const textStyles = {
  siteName: { fontWeight: '600' },
  count: { flexShrink: 0 },
  taskName: { fontWeight: '700', lineHeight: 18 },
} satisfies Record<string, TextStyle>;
