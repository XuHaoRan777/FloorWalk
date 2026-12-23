import { useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react-native';
import { View } from 'react-native';
import type { ViewStyle } from 'react-native';
import {
  followTemplateName,
  scheduleDefinitionSchema,
  scheduleTaskNameForSave,
  scheduleTaskNameMaxLength,
  type AdminSchedule,
  type ScheduleDay,
  type ScheduleTask,
} from '@libs/shared';
import { adminApi, type AdminTemplate } from '../../../lib/api/admin';
import tokens from '../../../mobile-tokens.json';
import { MobileButton, MobileText } from '../manager-ui';
import { MobileEmptyState } from '../mobile-empty-state';
import { MobileListCard } from '../mobile-list-card';
import { AdminCardAction, AdminCardActions } from './admin-card-action';
import { AdminDateTimeField } from './admin-datetime-field';
import {
  AdminField,
  AdminPage,
  AdminSelect,
  AdminToggle,
  ConfirmAction,
} from './admin-ui';
import { useAdminAction, useAdminResource } from './use-admin-data';

const weekdays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
type DraftTask = ScheduleTask & { key: string };
type DraftDay = Omit<ScheduleDay, 'tasks'> & { tasks: DraftTask[] };
type Draft = { id: string | null; name: string; days: DraftDay[] };
const loadSchedules = async () => {
  const [schedules, templates] = await Promise.all([
    adminApi.schedules(),
    adminApi.templates(),
  ]);
  return { schedules, templates };
};

export function SchedulesScreen() {
  const resource = useAdminResource(loadSchedules, {
    schedules: [] as AdminSchedule[],
    templates: [] as AdminTemplate[],
  });
  const action = useAdminAction();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [weekday, setWeekday] = useState('1');
  const nextKey = useRef(0);
  const edit = (schedule?: AdminSchedule) => {
    setWeekday('1');
    setDraft({
      id: schedule?.id ?? null,
      name: schedule?.name ?? '',
      days: Array.from({ length: 7 }, (_, index) => {
        const existing = schedule?.days.find(
          (day) => day.weekday === index + 1,
        );
        return {
          weekday: index + 1,
          enabled: existing?.enabled ?? true,
          tasks: (existing?.tasks ?? []).map((task) => ({
            ...task,
            key: `task-${nextKey.current++}`,
          })),
        };
      }),
    });
  };
  const day = draft?.days.find((entry) => entry.weekday === Number(weekday));
  const updateDay = (patch: Partial<DraftDay>) =>
    setDraft(
      (current) =>
        current && {
          ...current,
          days: current.days.map((entry) =>
            entry.weekday === Number(weekday) ? { ...entry, ...patch } : entry,
          ),
        },
    );
  const updateTask = (key: string, patch: Partial<ScheduleTask>) =>
    day &&
    updateDay({
      tasks: day.tasks.map((task) =>
        task.key === key ? { ...task, ...patch } : task,
      ),
    });
  const payload =
    draft &&
    ({
      ...draft,
      days: draft.days.map((entry) => ({
        ...entry,
        tasks: entry.tasks.map((task) => ({
          ...task,
          name: scheduleTaskNameForSave(
            task.name,
            resource.data.templates.find(
              (template) => template.id === task.templateId,
            )?.name,
          ),
        })),
      })),
    } as const);
  const parsed = payload && scheduleDefinitionSchema.safeParse(payload);
  const save = () => {
    if (!draft || !parsed?.success) return;
    void action.run(async () => {
      const saved = draft.id
        ? await adminApi.updateSchedule(draft.id, parsed.data)
        : await adminApi.createSchedule(parsed.data);
      resource.setData((current) => ({
        ...current,
        schedules: draft.id
          ? current.schedules.map((schedule) =>
              schedule.id === saved.id ? saved : schedule,
            )
          : [...current.schedules, saved],
      }));
      setDraft(null);
    }, '日程方案已保存。');
  };
  // 与巡检模板同一套（T02）：方案列表用列表卡片 178:165＋卡底文字操作，「删除方案」原位确认（裁决 #6）；
  // 方案编辑是整页表单，取消/保存固定在底部（同模板编辑）；每条任务一张卡片，开始/结束时刻并排，
  // 卡底危险色「移除…」文字操作（照旧无确认）。星期仍用选择器（测试按 selectOption 切换）。
  return (
    <AdminPage
      title="每日巡检时窗"
      routeHeader={{ label: '排班方案', subtitle: '每日任务时窗' }}
      visual="route"
      loading={resource.loading}
      busy={action.busy}
      error={action.error ?? resource.error}
      message={action.message}
      onRefresh={() => void resource.load()}
      fixedFooter={
        draft && day ? (
          <View style={styles.footer}>
            <MobileButton
              disabled={action.busy}
              onPress={() => setDraft(null)}
              style={styles.footerCancel}
              variant="secondary"
            >
              取消编辑
            </MobileButton>
            <MobileButton
              disabled={!parsed?.success}
              loading={action.busy}
              onPress={save}
              style={styles.footerSave}
            >
              {draft.id ? '保存方案' : '创建方案'}
            </MobileButton>
          </View>
        ) : undefined
      }
    >
      {draft && day ? (
        <>
          <View style={styles.card}>
            <AdminField
              label="方案名称"
              value={draft.name}
              onChangeText={(name) => setDraft({ ...draft, name })}
              disabled={action.busy}
              visual="route"
            />
            <MobileText size="xs" tone="muted">
              时刻按商家时区执行。结束不晚于开始时，表示次日结束；停用某天后不安排任务。
            </MobileText>
          </View>
          <View style={styles.card}>
            <AdminSelect
              label="编辑星期"
              value={weekday}
              onChange={(value) => value && setWeekday(value)}
              options={weekdays.map((label, index) => ({
                value: String(index + 1),
                label,
              }))}
              disabled={action.busy}
            />
            <AdminToggle
              label={`${weekdays[day.weekday - 1]}启用`}
              value={day.enabled}
              onChange={(enabled) => updateDay({ enabled })}
              disabled={action.busy}
            />
            <MobileText role="number" size="sm" tone="muted">
              {`本日 ${day.tasks.length} 条任务 · 已配置 ${draft.days.filter((entry) => entry.tasks.length).length} 天`}
            </MobileText>
          </View>
          <View style={styles.list}>
            {day.tasks.map((task, index) => {
              const label = `${weekdays[day.weekday - 1]}任务 ${index + 1}`;
              const taskDisabled = action.busy || !day.enabled;
              const nextDay = task.endsAt <= task.startsAt;
              return (
                <View key={task.key} style={styles.card}>
                  <AdminField
                    key={`${task.key}-name-${task.templateId}`}
                    label={`${label}任务名`}
                    value={task.name ?? ''}
                    onChangeText={(name) => updateTask(task.key, { name })}
                    maxLength={scheduleTaskNameMaxLength}
                    disabled={taskDisabled}
                    visual="route"
                  />
                  <AdminSelect
                    label={`${label}模板`}
                    value={task.templateId}
                    onChange={(templateId) => {
                      const previous = resource.data.templates.find(
                        (template) => template.id === task.templateId,
                      );
                      const next = resource.data.templates.find(
                        (template) => template.id === templateId,
                      );
                      updateTask(task.key, {
                        templateId,
                        name: followTemplateName(
                          task.name,
                          previous?.name,
                          next?.name,
                        ),
                      });
                    }}
                    options={resource.data.templates.map((template) => ({
                      value: template.id,
                      label: template.name,
                    }))}
                    disabled={taskDisabled}
                  />
                  <View style={styles.timeRow}>
                    <View style={styles.timeField}>
                      <AdminDateTimeField
                        label={`${label}开始时刻`}
                        mode="time"
                        value={task.startsAt}
                        onChange={(startsAt) =>
                          updateTask(task.key, { startsAt })
                        }
                        disabled={taskDisabled}
                      />
                    </View>
                    <View style={styles.timeField}>
                      <AdminDateTimeField
                        label={`${label}结束时刻`}
                        mode="time"
                        value={task.endsAt}
                        onChange={(endsAt) => updateTask(task.key, { endsAt })}
                        disabled={taskDisabled}
                      />
                    </View>
                  </View>
                  <MobileText size="sm" tone={nextDay ? 'primary' : 'muted'}>
                    {nextDay ? '次日结束' : '当日结束'}
                  </MobileText>
                  <AdminCardActions>
                    <AdminCardAction
                      disabled={taskDisabled}
                      onPress={() =>
                        updateDay({
                          tasks: day.tasks.filter(
                            (entry) => entry.key !== task.key,
                          ),
                        })
                      }
                      tone="danger"
                    >{`移除${label}`}</AdminCardAction>
                  </AdminCardActions>
                </View>
              );
            })}
          </View>
          {!day.tasks.length ? (
            <MobileEmptyState
              icon={<CalendarDays color={tokens.mobile.primaryText} size={20} />}
              title={day.enabled ? '这天暂无任务。' : '这天不安排任务。'}
            />
          ) : null}
          {!resource.data.templates.length ? (
            <MobileText size="sm" tone="muted">
              暂无模板，请先创建模板再添加任务。
            </MobileText>
          ) : null}
          <MobileButton
            variant="secondary"
            disabled={
              action.busy || !day.enabled || !resource.data.templates.length
            }
            onPress={() =>
              updateDay({
                tasks: [
                  ...day.tasks,
                  {
                    key: `task-${nextKey.current++}`,
                    templateId: '',
                    name: '',
                    startsAt: '09:00',
                    endsAt: '10:00',
                  },
                ],
              })
            }
          >
            添加任务
          </MobileButton>
        </>
      ) : (
        <>
          <MobileButton
            disabled={resource.loading || action.busy}
            onPress={() => edit()}
          >
            新建方案
          </MobileButton>
          {!resource.loading && !resource.data.schedules.length ? (
            <MobileEmptyState
              icon={<CalendarDays color={tokens.mobile.primaryText} size={20} />}
              title="暂无日程方案"
            />
          ) : null}
          <View style={styles.list}>
            {resource.data.schedules.map((schedule) => (
              <MobileListCard
                key={schedule.id}
                testID={`schedule-${schedule.id}`}
                title={schedule.name}
                subtitle={`${schedule.days.filter((entry) => entry.enabled).length} 天启用`}
              >
                <AdminCardActions
                  danger={
                    <ConfirmAction
                      label="删除方案"
                      detail={`删除「${schedule.name}」？被门店选用的方案不能删除。`}
                      disabled={action.busy}
                      onConfirm={() =>
                        void action.run(async () => {
                          await adminApi.deleteSchedule(schedule.id);
                          resource.setData((current) => ({
                            ...current,
                            schedules: current.schedules.filter(
                              (entry) => entry.id !== schedule.id,
                            ),
                          }));
                        }, '日程方案已删除。')
                      }
                    />
                  }
                >
                  <AdminCardAction
                    disabled={action.busy}
                    onPress={() => edit(schedule)}
                  >
                    编辑
                  </AdminCardAction>
                </AdminCardActions>
              </MobileListCard>
            ))}
          </View>
        </>
      )}
    </AdminPage>
  );
}

const styles = {
  list: { gap: tokens.mobileSpace.sm },
  card: {
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    gap: tokens.mobileSpace.md,
    padding: tokens.mobileSpace.md,
  },
  timeRow: { flexDirection: 'row', gap: tokens.mobileSpace.sm },
  timeField: { flex: 1, minWidth: 0 },
  footer: { flexDirection: 'row', gap: tokens.mobileSpace.sm },
  footerCancel: { flex: 1, minWidth: 0 },
  footerSave: { flex: 1.4, minWidth: 0 },
} satisfies Record<string, ViewStyle>;
