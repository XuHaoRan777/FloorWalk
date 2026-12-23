import { useState } from 'react';
import { Store } from 'lucide-react-native';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import {
  addScheduleSkipsRequestSchema,
  type AdminSchedule,
  type AdminSiteSchedule,
} from '@libs/shared';
import { adminApi } from '../../../lib/api/admin';
import tokens from '../../../mobile-tokens.json';
import { MobileButton, MobileText } from '../manager-ui';
import { MobileEmptyState } from '../mobile-empty-state';
import { MobileListCard } from '../mobile-list-card';
import { MobileStatusTag } from '../mobile-status-tag';
import { AdminDateTimeField } from './admin-datetime-field';
import {
  AdminField,
  AdminPage,
  AdminSelect,
  AdminToggle,
  ConfirmAction,
} from './admin-ui';
import { useAdminAction, useAdminResource } from './use-admin-data';

// 区块标题：与巡检模板（T02）同一写法（16/500，右侧次级说明）。
function SectionHeading({ title, aside }: { title: string; aside?: string }) {
  return (
    <View style={styles.sectionHeading}>
      <MobileText role="fixed" size="lg" style={textStyles.sectionTitle}>
        {title}
      </MobileText>
      {aside ? (
        <MobileText role="number" size="sm" tone="muted">
          {aside}
        </MobileText>
      ) : null}
    </View>
  );
}

type SiteScheduleData = {
  sites: AdminSiteSchedule[];
  schedules: AdminSchedule[];
};

async function loadSiteSchedules(): Promise<SiteScheduleData> {
  const [sites, schedules] = await Promise.all([
    adminApi.siteSchedules(),
    adminApi.schedules(),
  ]);
  return { sites, schedules };
}

export function SiteSchedulesScreen() {
  const resource = useAdminResource(loadSiteSchedules, {
    sites: [] as AdminSiteSchedule[],
    schedules: [] as AdminSchedule[],
  });
  const action = useAdminAction();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [scheduleId, setScheduleId] = useState('');
  const [startsOn, setStartsOn] = useState('');
  const [endsOn, setEndsOn] = useState('');
  const [note, setNote] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const disabled = resource.loading || action.busy;
  const batchDisabled = disabled || !selectedIds.length;

  function assignSchedule() {
    setValidationError(null);
    void action.run(async () => {
      const sites = await adminApi.assignSchedule({
        siteIds: selectedIds,
        scheduleId: scheduleId || null,
      });
      resource.setData((current) => ({ ...current, sites }));
    }, `已为 ${selectedIds.length} 家门店更新方案。`);
  }

  function addSkips() {
    const parsed = addScheduleSkipsRequestSchema.safeParse({
      siteIds: selectedIds,
      startsOn,
      endsOn,
      note: note || null,
    });
    if (!parsed.success) {
      setValidationError('请选择有效的起止日期，结束日期不能早于开始日期。');
      return;
    }
    setValidationError(null);
    void action.run(async () => {
      const sites = await adminApi.addScheduleSkips(parsed.data);
      resource.setData((current) => ({ ...current, sites }));
    }, `已为 ${selectedIds.length} 家门店添加跳过日期。`);
  }

  function deleteSkip(id: string) {
    setValidationError(null);
    void action.run(async () => {
      await adminApi.deleteScheduleSkip(id);
      resource.setData((current) => ({
        ...current,
        sites: current.sites.map((site) => ({
          ...site,
          skippedRanges: site.skippedRanges.filter((range) => range.id !== id),
        })),
      }));
    }, '跳过日期区间已删除。');
  }

  // 与巡检模板、门店目录同一套（T01/T02）：两段批量设置各一张卡片，区块标题在卡外；
  // 门店用列表卡片 178:165（门店名为标题、编码为副行，停用用独立标签），选中门店卡片转选中态；
  // 跳过区间是卡内分隔的子行，「删除跳过区间」照旧原位确认（裁决 #6）。
  return (
    <AdminPage
      title="门店日程"
      routeHeader={{
        label: '门店排班',
        subtitle: `${resource.data.sites.length} 家门店`,
      }}
      visual="route"
      loading={resource.loading}
      busy={action.busy}
      error={validationError ?? action.error ?? resource.error}
      message={action.message}
      onRefresh={() => void resource.load()}
    >
      <MobileText role="number" size="sm" tone="muted">
        已选择 {selectedIds.length} 家门店。先选择下方门店，再批量设置。
      </MobileText>
      <SectionHeading title="批量选用方案" />
      <View style={styles.card}>
        <AdminSelect
          label="选用方案"
          value={scheduleId}
          onChange={setScheduleId}
          options={resource.data.schedules.map((schedule) => ({
            value: schedule.id,
            label: schedule.name,
          }))}
          disabled={batchDisabled}
        />
        <MobileText size="xs" tone="muted">
          方案留空（请选择）表示不选用方案，应用后会取消所选门店的方案。
        </MobileText>
        {!resource.loading && !resource.data.schedules.length ? (
          <MobileText size="xs" tone="muted">
            暂无方案，请先到「日程方案」页创建。
          </MobileText>
        ) : null}
        <MobileButton disabled={batchDisabled} onPress={assignSchedule}>
          应用方案
        </MobileButton>
      </View>
      <SectionHeading title="批量添加跳过日期" />
      <View style={styles.card}>
        <View style={styles.dateRow}>
          <View style={styles.dateField}>
            <AdminDateTimeField
              label="跳过开始日期"
              mode="date"
              value={startsOn}
              onChange={(value) => {
                setStartsOn(value);
                setValidationError(null);
              }}
              disabled={batchDisabled}
            />
          </View>
          <View style={styles.dateField}>
            <AdminDateTimeField
              label="跳过结束日期"
              mode="date"
              value={endsOn}
              onChange={(value) => {
                setEndsOn(value);
                setValidationError(null);
              }}
              disabled={batchDisabled}
            />
          </View>
        </View>
        <AdminField
          label="跳过备注（可选）"
          value={note}
          onChangeText={setNote}
          disabled={batchDisabled}
          visual="route"
        />
        <MobileText size="xs" tone="muted">
          日期含起止两天，可只选一天；重叠区间会分别保留。
        </MobileText>
        <MobileButton disabled={batchDisabled} onPress={addSkips}>
          添加跳过日期
        </MobileButton>
      </View>
      {!resource.loading && !resource.data.sites.length ? (
        <MobileEmptyState
          icon={<Store color={tokens.mobile.primaryText} size={20} />}
          title="暂无门店，请先到「门店」页创建。"
        />
      ) : null}
      <View style={styles.list}>
        {resource.data.sites.map((site) => {
          const selected = selectedIds.includes(site.siteId);
          return (
            <MobileListCard
              key={site.siteId}
              testID={`site-schedule-${site.siteId}`}
              state={selected ? 'selected' : 'default'}
              title={site.siteName}
              subtitle={site.siteCode}
              trailing={
                !site.active ? (
                  <MobileStatusTag status="disabled" label="已停用" />
                ) : undefined
              }
            >
              <AdminToggle
                label={`选择门店 ${site.siteCode}`}
                value={selected}
                onChange={(next) =>
                  setSelectedIds((current) =>
                    next
                      ? [...current, site.siteId]
                      : current.filter((id) => id !== site.siteId),
                  )
                }
                disabled={disabled}
              />
              <MobileText numberOfLines={2} size="sm">
                所选方案：{site.scheduleName ?? '未选用方案'}
              </MobileText>
              {!site.skippedRanges.length ? (
                <MobileText size="sm" tone="muted">
                  无跳过区间
                </MobileText>
              ) : (
                site.skippedRanges.map((range) => (
                  <View key={range.id} style={styles.range}>
                    <MobileText role="number" size="base">
                      {`${range.startsOn} 至 ${range.endsOn}`}
                    </MobileText>
                    {range.note ? (
                      <MobileText size="sm" tone="muted">
                        {range.note}
                      </MobileText>
                    ) : null}
                    <ConfirmAction
                      label="删除跳过区间"
                      detail={`确定删除「${site.siteName}」的 ${range.startsOn} 至 ${range.endsOn} 跳过区间？`}
                      disabled={disabled}
                      onConfirm={() => deleteSkip(range.id)}
                    />
                  </View>
                ))
              )}
            </MobileListCard>
          );
        })}
      </View>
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
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 32,
    paddingTop: tokens.mobileSpace.sm,
  },
  dateRow: { flexDirection: 'row', gap: tokens.mobileSpace.sm },
  dateField: { flex: 1, minWidth: 0 },
  range: {
    borderTopColor: tokens.mobile.border,
    borderTopWidth: 1,
    gap: tokens.mobileSpace.xs,
    paddingTop: tokens.mobileSpace.sm,
  },
} satisfies Record<string, ViewStyle>;

const textStyles = {
  sectionTitle: { fontWeight: '500' },
} satisfies Record<string, TextStyle>;
