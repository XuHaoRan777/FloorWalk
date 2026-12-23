import { useState } from 'react';
import { View } from 'react-native';
import type { ViewStyle } from 'react-native';
import type { AiStandard } from '@libs/shared';
import { adminApi } from '../../../lib/api/admin';
import tokens from '../../../mobile-tokens.json';
import { MobileButton } from '../manager-ui';
import { MobileBottomSheet } from '../mobile-bottom-sheet';
import { MobileEmptyState } from '../mobile-empty-state';
import { MobileListCard } from '../mobile-list-card';
import { AdminCardAction, AdminCardActions } from './admin-card-action';
import { AdminField, AdminPage, ConfirmAction } from './admin-ui';
import { useAdminAction, useAdminResource } from './use-admin-data';

type StandardDraft = {
  id: string | null;
  name: string;
  prompt: string;
};

export function AiStandardsScreen() {
  const resource = useAdminResource(adminApi.aiStandards, [] as AiStandard[]);
  const action = useAdminAction();
  const [draft, setDraft] = useState<StandardDraft | null>(null);

  function save() {
    if (!draft) return;
    void action.run(
      async () => {
        const input = { name: draft.name.trim(), prompt: draft.prompt };
        const saved = draft.id
          ? await adminApi.updateAiStandard(draft.id, input)
          : await adminApi.createAiStandard(input);
        resource.setData((current) =>
          draft.id
            ? current.map((standard) =>
                standard.id === saved.id ? saved : standard,
              )
            : [...current, saved],
        );
        setDraft(null);
      },
      draft.id ? 'AI 标准已更新。' : 'AI 标准已创建。',
    );
  }

  // 与店长账号、门店目录同一套：二级页顶栏（裁决 #3）、列表卡片 178:165 标题为标准名，
  // 编辑是卡底文字操作，删除是危险色文字链接原位确认（裁决 #6）；新建、编辑表单进底部弹层 252:26，
  // 弹层打开时提交失败挂在弹层里，字段保留。删除被模板引用拦截的提示照旧挂页面顶部。
  return (
    <AdminPage
      title="AI 审核标准"
      routeHeader={{ label: 'AI 标准', subtitle: '来自当前巡检项目' }}
      visual="route"
      loading={resource.loading}
      busy={action.busy}
      error={draft ? resource.error : (action.error ?? resource.error)}
      message={action.message}
      onRefresh={() => void resource.load()}
    >
      <MobileButton
        disabled={resource.loading || action.busy}
        onPress={() => setDraft({ id: null, name: '', prompt: '' })}
      >
        新建标准
      </MobileButton>
      {!resource.loading && !resource.data.length ? (
        <MobileEmptyState title="暂无 AI 标准" />
      ) : null}
      <View style={styles.list}>
        {resource.data.map((standard) => (
          <MobileListCard
            key={standard.id}
            testID={`standard-${standard.id}`}
            title={standard.name}
          >
            <AdminCardActions
              danger={
                <ConfirmAction
                  label="删除"
                  detail={`确定删除 AI 标准「${standard.name}」？`}
                  disabled={resource.loading || action.busy}
                  onConfirm={() =>
                    void action.run(async () => {
                      await adminApi.deleteAiStandard(standard.id);
                      resource.setData((current) =>
                        current.filter((entry) => entry.id !== standard.id),
                      );
                    }, 'AI 标准已删除。')
                  }
                />
              }
            >
              <AdminCardAction
                disabled={resource.loading || action.busy}
                onPress={() =>
                  setDraft({
                    id: standard.id,
                    name: standard.name,
                    prompt: standard.prompt,
                  })
                }
              >
                编辑
              </AdminCardAction>
            </AdminCardActions>
          </MobileListCard>
        ))}
      </View>
      {draft ? (
        <MobileBottomSheet
          title={draft.id ? '编辑标准' : '新建标准'}
          error={action.error}
          busy={action.busy}
          onClose={() => setDraft(null)}
          actions={
            <>
              <MobileButton
                disabled={action.busy}
                onPress={() => setDraft(null)}
                style={styles.sheetAction}
                variant="secondary"
              >
                取消编辑
              </MobileButton>
              <MobileButton
                disabled={
                  resource.loading || !draft.name.trim() || !draft.prompt.length
                }
                loading={action.busy}
                onPress={save}
                style={styles.sheetAction}
              >
                {draft.id ? '保存标准' : '创建标准'}
              </MobileButton>
            </>
          }
        >
          <AdminField
            label="标准名称"
            value={draft.name}
            onChangeText={(name) => setDraft({ ...draft, name })}
            disabled={action.busy}
            visual="route"
          />
          <AdminField
            label="提示词"
            value={draft.prompt}
            onChangeText={(prompt) => setDraft({ ...draft, prompt })}
            maxLength={4000}
            multiline
            disabled={action.busy}
            visual="route"
          />
        </MobileBottomSheet>
      ) : null}
    </AdminPage>
  );
}

const styles = {
  list: { gap: tokens.mobileSpace.sm },
  sheetAction: { flex: 1, minWidth: 0 },
} satisfies Record<string, ViewStyle>;
