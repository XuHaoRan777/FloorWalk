import { useState } from 'react';
import { View } from 'react-native';
import type { ViewStyle } from 'react-native';
import type { AdminSite } from '@libs/shared';
import { adminApi } from '../../../lib/api/admin';
import tokens from '../../../mobile-tokens.json';
import { MobileButton, MobileText } from '../manager-ui';
import { MobileBottomSheet } from '../mobile-bottom-sheet';
import { MobileEmptyState } from '../mobile-empty-state';
import { MobileListCard } from '../mobile-list-card';
import { MobileStatusTag } from '../mobile-status-tag';
import { AdminCardAction, AdminCardActions } from './admin-card-action';
import { AdminField, AdminPage, ConfirmAction } from './admin-ui';
import { useAdminAction, useAdminResource } from './use-admin-data';

// FW-053 裁决 #3：从管理页推入的二级页，用二级页顶栏（返回行＋标题摘要，无品牌行），同店长账号。
// 门店用列表卡片 178:165：门店名为标题、编码为副行，状态用独立标签（启用 / 已停用，同 T02/T03）；
// 「店长：…」为次级行；改名是卡底文字操作，停用/重新启用照旧原位确认（裁决 #6）。
// 新建、改名表单进底部弹层 252:26，提交失败的错误挂在弹层里，字段保留。
export function SitesScreen() {
  const resource = useAdminResource(adminApi.sites, [] as AdminSite[]);
  const action = useAdminAction();
  const [draft, setDraft] = useState<{
    id: string | null;
    code: string;
    name: string;
  } | null>(null);

  function save() {
    if (!draft) return;
    void action.run(
      async () => {
        if (draft.id) {
          const updated = await adminApi.updateSite(draft.id, {
            name: draft.name.trim(),
          });
          resource.setData((current) =>
            current.map((site) =>
              site.id === updated.id ? { ...site, ...updated } : site,
            ),
          );
        } else {
          const created = await adminApi.createSite({
            code: draft.code.trim(),
            name: draft.name.trim(),
          });
          resource.setData((current) => [
            ...current,
            { ...created, storeManagers: [] },
          ]);
        }
        setDraft(null);
      },
      draft.id ? '门店名称已更新。' : '门店已创建。',
    );
  }

  return (
    <AdminPage
      title="门店目录"
      routeHeader={{
        label: '门店管理',
        subtitle: `${resource.data.length} 家门店`,
      }}
      visual="route"
      loading={resource.loading}
      busy={action.busy}
      error={draft ? resource.error : (action.error ?? resource.error)}
      message={action.message}
      onRefresh={() => void resource.load()}
    >
      <MobileButton
        disabled={resource.loading || action.busy}
        onPress={() => setDraft({ id: null, code: '', name: '' })}
      >
        新建门店
      </MobileButton>
      {!resource.loading && !resource.data.length ? (
        <MobileEmptyState title="暂无门店" />
      ) : null}
      <View style={styles.list}>
        {resource.data.map((site) => (
          <MobileListCard
            key={site.id}
            testID={`site-${site.id}`}
            title={site.name}
            subtitle={site.code}
            trailing={
              site.active ? (
                <MobileStatusTag status="completed" label="启用" />
              ) : (
                <MobileStatusTag status="disabled" label="已停用" />
              )
            }
          >
            <MobileText numberOfLines={2} size="sm">
              店长：
              {site.storeManagers
                .map((manager) => manager.displayName)
                .join('、') || '暂无店长'}
            </MobileText>
            <AdminCardActions
              danger={
                <ConfirmAction
                  label={site.active ? '停用' : '重新启用'}
                  tone={site.active ? 'danger' : 'primary'}
                  detail={
                    site.active
                      ? `停用「${site.name}」后，店长将不能新建巡检。`
                      : `重新启用「${site.name}」？`
                  }
                  disabled={action.busy}
                  onConfirm={() =>
                    void action.run(async () => {
                      const updated = await adminApi.updateSite(site.id, {
                        active: !site.active,
                      });
                      resource.setData((current) =>
                        current.map((entry) =>
                          entry.id === site.id
                            ? { ...entry, ...updated }
                            : entry,
                        ),
                      );
                    }, '门店状态已更新。')
                  }
                />
              }
            >
              <AdminCardAction
                disabled={action.busy}
                onPress={() =>
                  setDraft({ id: site.id, code: site.code, name: site.name })
                }
              >
                改名
              </AdminCardAction>
            </AdminCardActions>
          </MobileListCard>
        ))}
      </View>
      {draft ? (
        <MobileBottomSheet
          title={draft.id ? '门店改名' : '新建门店'}
          description={draft.id ? draft.code : undefined}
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
                disabled={!draft.name.trim() || !draft.code.trim()}
                loading={action.busy}
                onPress={save}
                style={styles.sheetAction}
              >
                {draft.id ? '保存名称' : '创建门店'}
              </MobileButton>
            </>
          }
        >
          {!draft.id ? (
            <AdminField
              label="门店编码"
              value={draft.code}
              onChangeText={(code) => setDraft({ ...draft, code })}
              disabled={action.busy}
              visual="route"
            />
          ) : null}
          <AdminField
            label="门店名称"
            value={draft.name}
            onChangeText={(name) => setDraft({ ...draft, name })}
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
