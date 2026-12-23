import { useRef, useState } from 'react';
import type { AiStandard, QuickSetupTemplateRequest } from '@libs/shared';
import { adminApi, type AdminTemplate } from '../../../lib/api/admin';
import { FileText } from 'lucide-react-native';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import tokens from '../../../mobile-tokens.json';
import { MobileButton, MobileText } from '../manager-ui';
import { MobileEmptyState } from '../mobile-empty-state';
import { MobileListCard } from '../mobile-list-card';
import { AdminCardAction, AdminCardActions } from './admin-card-action';
import { AdminField, AdminPage, AdminSelect, AdminToggle } from './admin-ui';
import { useAdminAction, useAdminResource } from './use-admin-data';
import type { Draft, DraftItem } from './templates-screen.types';

// 区块标题：与审核列表、今日页同一写法（文楷 16/500，右侧次级计数）。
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
const quickOptions = [
  ['coffee', '咖啡店'],
  ['restaurant', '餐馆'],
  ['florist', '花店'],
] as const;
const loadTemplates = () =>
  Promise.all([adminApi.templates(), adminApi.aiStandards()]).then(
    ([templates, standards]) => ({ templates, standards }),
  );

export function TemplatesScreen() {
  const resource = useAdminResource(loadTemplates, {
    templates: [] as AdminTemplate[],
    standards: [] as AiStandard[],
  });
  const action = useAdminAction();
  const [draft, setDraft] = useState<Draft | null>(null);
  const nextKey = useRef(0);
  const newItem = (): DraftItem => ({
    key: `new-${nextKey.current++}`,
    title: '',
    minPhotoCount: '0',
    acceptanceCriteria: '',
    critical: false,
  });
  const edit = (template: AdminTemplate) =>
    setDraft({
      ...template,
      aiStandardId: template.aiStandardId ?? '',
      items: template.items.map((item) => ({
        ...item,
        key: item.id,
        minPhotoCount: String(item.minPhotoCount),
      })),
    });
  const update = (patch: Partial<Draft>) =>
    setDraft((current) => current && { ...current, ...patch });
  const updateItem = (index: number, patch: Partial<DraftItem>) =>
    draft &&
    update({
      items: draft.items.map((item, itemIndex) =>
        index === itemIndex ? { ...item, ...patch } : item,
      ),
    });
  const moveItem = (index: number, direction: -1 | 1) => {
    if (!draft) return;
    const items = [...draft.items];
    [items[index], items[index + direction]] = [
      items[index + direction],
      items[index],
    ];
    update({ items });
  };
  const quickSetup = (kind: QuickSetupTemplateRequest['kind']) =>
    void action.run(async () => {
      const result = await adminApi.quickSetupTemplate({ kind });
      resource.setData((current) => ({
        templates: [...current.templates, result.template],
        standards: [...current.standards, result.standard],
      }));
    }, '模板和 AI 审核标准已生成，可在列表中编辑。');
  const invalid =
    !draft ||
    !draft.name.trim() ||
    !draft.items.length ||
    (draft.aiEnabled && !draft.aiStandardId) ||
    draft.items.some(
      (item) =>
        !item.title.trim() ||
        !/^(?:[0-9]|10)$/.test(item.minPhotoCount) ||
        item.acceptanceCriteria.length > 500,
    );
  function save() {
    if (!draft || invalid) return;
    void action.run(async () => {
      const input = {
        name: draft.name.trim(),
        aiEnabled: draft.aiEnabled,
        aiStandardId: draft.aiStandardId || null,
        items: draft.items.map((item, index) => ({
          position: index + 1,
          title: item.title.trim(),
          minPhotoCount: Number(item.minPhotoCount),
          acceptanceCriteria: item.acceptanceCriteria,
          critical: item.critical,
        })),
      };
      const saved = draft.id
        ? await adminApi.updateTemplate(draft.id, input)
        : await adminApi.createTemplate(input);
      resource.setData((current) => ({
        ...current,
        templates: draft.id
          ? current.templates.map((template) =>
              template.id === saved.id ? saved : template,
            )
          : [...current.templates, saved],
      }));
      setDraft(null);
    }, '模板已保存。');
  }

  // 与店长账号、门店目录同一套：二级页顶栏（裁决 #3）、列表卡片 178:165、卡内文字操作。
  // 模板编辑仍是整页表单（specs：底部取消与保存固定在导航栏上方），分「审核设置」「检查项」两段，
  // 每个检查项一张卡片：序号行右侧上移/下移，卡底危险色「移除检查项」（无确认步骤，照旧直接移除）。
  return (
    <AdminPage
      title="巡检模板"
      routeHeader={{
        label: '巡检模板',
        subtitle: `${resource.data.templates.length} 个任务模板`,
      }}
      visual="route"
      loading={resource.loading}
      busy={action.busy}
      error={action.error ?? resource.error}
      message={action.message}
      onRefresh={() => void resource.load()}
      fixedFooter={
        draft ? (
          <View style={styles.footer}>
            <MobileButton
              disabled={action.busy}
              onPress={() => setDraft(null)}
              style={styles.footerCancel}
              variant="secondary"
            >
              取消
            </MobileButton>
            <MobileButton
              disabled={invalid}
              loading={action.busy}
              onPress={save}
              style={styles.footerSave}
            >
              {action.busy ? '保存中…' : draft.id ? '保存模板' : '创建模板'}
            </MobileButton>
          </View>
        ) : undefined
      }
    >
      {draft ? (
        <>
          <View style={styles.card}>
            <AdminField
              label="模板名称"
              value={draft.name}
              onChangeText={(name) => update({ name })}
              disabled={action.busy}
              maxLength={80}
              visual="route"
            />
          </View>
          <SectionHeading title="审核设置" />
          <View style={styles.card}>
            <AdminToggle
              label="启用 AI 审核"
              value={draft.aiEnabled}
              onChange={(aiEnabled) => update({ aiEnabled })}
              disabled={action.busy}
            />
            <AdminSelect
              label="AI 审核标准"
              value={draft.aiStandardId}
              onChange={(aiStandardId) => update({ aiStandardId })}
              disabled={action.busy}
              options={resource.data.standards.map((standard) => ({
                value: standard.id,
                label: standard.name,
              }))}
            />
            <MobileText size="xs" tone="muted">
              {resource.data.standards.length
                ? '启用 AI 时必须选择审核标准；关闭时可不选。'
                : '暂无审核标准，请先创建标准，或取消编辑后使用快捷配置。'}
            </MobileText>
          </View>
          <SectionHeading title="检查项" aside={`${draft.items.length} 项`} />
          <MobileText size="xs" tone="muted">
            最少照片数为 0 时不需拍照，巡检提交时必须填写备注。
          </MobileText>
          <View style={styles.list}>
            {draft.items.map((item, index) => (
              <View
                key={item.key}
                style={styles.card}
                testID={`template-item-${index + 1}`}
              >
                <View style={styles.itemHeading}>
                  <MobileText
                    role="number"
                    size="lg"
                    style={textStyles.itemIndex}
                    tone="primary"
                  >
                    {`${String(index + 1).padStart(2, '0')} / ${String(draft.items.length).padStart(2, '0')}`}
                  </MobileText>
                  <View style={styles.itemMoves}>
                    <AdminCardAction
                      disabled={action.busy || index === 0}
                      onPress={() => moveItem(index, -1)}
                    >
                      上移
                    </AdminCardAction>
                    <AdminCardAction
                      disabled={action.busy || index === draft.items.length - 1}
                      onPress={() => moveItem(index, 1)}
                    >
                      下移
                    </AdminCardAction>
                  </View>
                </View>
                <AdminField
                  label={`检查项 ${index + 1} 标题`}
                  value={item.title}
                  onChangeText={(title) => updateItem(index, { title })}
                  disabled={action.busy}
                  visual="route"
                />
                <AdminField
                  label={`检查项 ${index + 1} 最少照片张数`}
                  value={item.minPhotoCount}
                  onChangeText={(minPhotoCount) =>
                    updateItem(index, { minPhotoCount })
                  }
                  keyboardType="number-pad"
                  maxLength={2}
                  disabled={action.busy}
                  visual="route"
                />
                <AdminField
                  label={`检查项 ${index + 1} 验收要点`}
                  value={item.acceptanceCriteria}
                  onChangeText={(acceptanceCriteria) =>
                    updateItem(index, { acceptanceCriteria })
                  }
                  multiline
                  maxLength={500}
                  disabled={action.busy}
                  visual="route"
                />
                <AdminToggle
                  label={`检查项 ${index + 1} 严重项`}
                  value={item.critical}
                  onChange={(critical) => updateItem(index, { critical })}
                  disabled={action.busy}
                />
                <AdminCardActions>
                  <AdminCardAction
                    disabled={action.busy || draft.items.length === 1}
                    onPress={() =>
                      update({
                        items: draft.items.filter(
                          (_, itemIndex) => itemIndex !== index,
                        ),
                      })
                    }
                    tone="danger"
                  >
                    移除检查项
                  </AdminCardAction>
                </AdminCardActions>
              </View>
            ))}
          </View>
          <MobileButton
            disabled={action.busy}
            onPress={() => update({ items: [...draft.items, newItem()] })}
            variant="secondary"
          >
            添加检查项
          </MobileButton>
        </>
      ) : (
        <>
          <MobileButton
            disabled={resource.loading || action.busy}
            onPress={() =>
              setDraft({
                id: null,
                name: '',
                aiEnabled: true,
                aiStandardId: '',
                items: [newItem()],
              })
            }
          >
            新建模板
          </MobileButton>
          <SectionHeading title="快捷配置" aside="模板与审核标准" />
          <View style={styles.quickRow}>
            {quickOptions.map(([kind, label]) => (
              <MobileButton
                key={kind}
                variant="secondary"
                disabled={resource.loading || action.busy}
                onPress={() => quickSetup(kind)}
                style={styles.quickAction}
              >
                {label}
              </MobileButton>
            ))}
          </View>
          {!resource.loading && !resource.data.templates.length ? (
            <MobileEmptyState
              icon={<FileText color={tokens.mobile.primaryText} size={20} />}
              title="暂无模板"
              description="使用快捷配置生成模板，或新建模板。"
            />
          ) : null}
          <View style={styles.list}>
            {resource.data.templates.map((template) => (
              <MobileListCard
                key={template.id}
                onPress={() => edit(template)}
                testID={`template-${template.id}`}
                title={template.name}
                subtitle={`${template.items.length} 项 · AI ${template.aiEnabled ? '启用' : '关闭'}`}
                trailing={
                  <MobileText
                    role="fixed"
                    size="base"
                    style={textStyles.editLabel}
                    tone="primary"
                  >
                    编辑
                  </MobileText>
                }
              />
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
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 32,
    paddingTop: tokens.mobileSpace.sm,
  },
  itemHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  itemMoves: { flexDirection: 'row', gap: tokens.mobileSpace.xs },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.mobileSpace.sm },
  quickAction: { flex: 1, minWidth: 96 },
  footer: { flexDirection: 'row', gap: tokens.mobileSpace.sm },
  footerCancel: { flex: 1, minWidth: 0 },
  footerSave: { flex: 1.4, minWidth: 0 },
} satisfies Record<string, ViewStyle>;

const textStyles = {
  sectionTitle: { fontWeight: '500' },
  itemIndex: {
    fontFamily: tokens.mobileFont.display.regular,
    fontVariant: ['tabular-nums'],
  },
  editLabel: { fontFamily: tokens.font.sans.medium, fontWeight: '500' },
} satisfies Record<string, TextStyle>;
