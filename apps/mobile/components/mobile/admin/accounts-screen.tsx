import { useState } from 'react';
import { View } from 'react-native';
import type { ViewStyle } from 'react-native';
import type { AdminSite, AdminUser } from '@libs/shared';
import { adminApi } from '../../../lib/api/admin';
import tokens from '../../../mobile-tokens.json';
import { MobileButton, MobileText } from '../manager-ui';
import { MobileBottomSheet } from '../mobile-bottom-sheet';
import { MobileEmptyState } from '../mobile-empty-state';
import { MobileListCard } from '../mobile-list-card';
import { MobileStatusTag } from '../mobile-status-tag';
import { AdminCardAction, AdminCardActions } from './admin-card-action';
import {
  AdminField,
  AdminPage,
  AdminSelect,
  ConfirmAction,
} from './admin-ui';
import { useAdminAction, useAdminResource } from './use-admin-data';

// 状态与 T02/T03 一样用独立标签：已停用（灰）、待首次改密（蓝）、启用（绿），文字不变。
function AccountStatus({ user }: { user: AdminUser }) {
  if (user.disabled) return <MobileStatusTag status="disabled" label="已停用" />;
  if (user.mustChangePassword)
    return <MobileStatusTag status="pending" label="待首次改密" />;
  return <MobileStatusTag status="completed" label="启用" />;
}

const loadAccounts = async () => {
  const [users, sites] = await Promise.all([
    adminApi.users(),
    adminApi.sites(),
  ]);
  return { users, sites };
};

type Draft = {
  id: string | null;
  displayName: string;
  loginName: string;
  siteId: string;
  password: string;
  role: AdminUser['role'];
};

export function AccountsScreen() {
  const resource = useAdminResource(loadAccounts, {
    users: [] as AdminUser[],
    sites: [] as AdminSite[],
  });
  const action = useAdminAction();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [resetUser, setResetUser] = useState<AdminUser | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const updateDraft = (patch: Partial<Draft>) =>
    setDraft((current) => current && { ...current, ...patch });
  const replaceUser = (user: AdminUser) =>
    resource.setData((current) => ({
      ...current,
      users: current.users.map((entry) =>
        entry.id === user.id ? user : entry,
      ),
    }));

  function save() {
    if (!draft) return;
    void action.run(
      async () => {
        if (draft.id) {
          replaceUser(
            await adminApi.updateUser(draft.id, {
              displayName: draft.displayName.trim(),
              ...(draft.role === 'store_manager'
                ? { siteId: draft.siteId }
                : {}),
            }),
          );
        } else {
          const created = await adminApi.createUser({
            loginName: draft.loginName.trim(),
            displayName: draft.displayName.trim(),
            role: 'store_manager',
            siteId: draft.siteId,
            password: draft.password,
          });
          resource.setData((current) => ({
            ...current,
            users: [...current.users, created],
          }));
        }
        setDraft(null);
      },
      draft.id ? '账号已更新。' : '店长已创建，首次登录需修改密码。',
    );
  }


  function resetPassword() {
    if (!resetUser) return;
    void action.run(async () => {
      await adminApi.resetPassword(resetUser.id, newPassword);
      replaceUser({ ...resetUser, mustChangePassword: true });
      setResetUser(null);
      setNewPassword('');
    }, '密码已重置，下次登录需修改密码。');
  }

  function closeReset() {
    setResetUser(null);
    setNewPassword('');
  }

  const sheetOpen = Boolean(draft || resetUser);

  // FW-053 裁决 #3：从管理页推入的二级页，用二级页顶栏（返回行＋标题摘要，无品牌行）。
  // 账号用列表卡片 178:165：昵称为标题、状态标签在右；角色·门店、登录名为次级行；
  // 编辑、重置密码是卡底文字操作，停用/重新启用照旧原位确认（裁决 #6）。
  // 新建、编辑、重置密码表单进底部弹层 252:26，列表留在遮罩下；弹层打开时提交失败挂在弹层里，字段保留。
  return (
    <AdminPage
      title="店长账号"
      routeHeader={{
        label: '账号管理',
        subtitle: `${resource.data.users.filter((user) => user.role === 'store_manager').length} 个门店店长`,
      }}
      visual="route"
      loading={resource.loading}
      busy={action.busy}
      error={sheetOpen ? resource.error : (action.error ?? resource.error)}
      message={action.message}
      onRefresh={() => void resource.load()}
    >
      <MobileButton
        disabled={resource.loading || action.busy}
        onPress={() =>
          setDraft({
            id: null,
            displayName: '',
            loginName: '',
            siteId: '',
            password: '',
            role: 'store_manager',
          })
        }
      >
        新建店长
      </MobileButton>
      {!resource.loading && !resource.data.users.length ? (
        <MobileEmptyState title="暂无账号" />
      ) : null}
      <View style={styles.list}>
        {resource.data.users.map((user) => (
          <MobileListCard
            key={user.id}
            testID={`account-${user.id}`}
            title={user.displayName}
            trailing={<AccountStatus user={user} />}
          >
            <View style={styles.details}>
              <MobileText numberOfLines={1} size="sm">
                {`${user.role === 'admin' ? '管理员' : '店长'} · ${user.site?.name ?? '不绑定门店'}`}
              </MobileText>
              <MobileText numberOfLines={1} size="xs" tone="muted">
                {user.loginName}
              </MobileText>
            </View>
            <AdminCardActions
              danger={
                <ConfirmAction
                  label={user.disabled ? '重新启用' : '停用'}
                  tone={user.disabled ? 'primary' : 'danger'}
                  detail={`确定${user.disabled ? '重新启用' : '停用'}「${user.displayName}」？`}
                  disabled={action.busy}
                  onConfirm={() =>
                    void action.run(
                      async () =>
                        replaceUser(
                          await adminApi.updateUser(user.id, {
                            disabled: !user.disabled,
                          }),
                        ),
                      '账号状态已更新。',
                    )
                  }
                />
              }
            >
              <AdminCardAction
                disabled={action.busy}
                onPress={() =>
                  setDraft({
                    id: user.id,
                    displayName: user.displayName,
                    loginName: user.loginName,
                    siteId: user.site?.id ?? '',
                    password: '',
                    role: user.role,
                  })
                }
              >
                编辑
              </AdminCardAction>
              <AdminCardAction
                disabled={action.busy}
                onPress={() => {
                  setResetUser(user);
                  setNewPassword('');
                }}
              >
                重置密码
              </AdminCardAction>
            </AdminCardActions>
          </MobileListCard>
        ))}
      </View>
      {draft ? (
        <MobileBottomSheet
          title={draft.id ? '编辑账号' : '新建店长'}
          description={draft.id ? draft.loginName : undefined}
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
                  !draft.displayName.trim() ||
                  (draft.role === 'store_manager' && !draft.siteId) ||
                  (!draft.id &&
                    (!draft.loginName.trim() || draft.password.length < 8))
                }
                loading={action.busy}
                onPress={save}
                style={styles.sheetAction}
              >
                {draft.id ? '保存账号' : '创建店长'}
              </MobileButton>
            </>
          }
        >
          <AdminField
            label="昵称"
            value={draft.displayName}
            onChangeText={(displayName) => updateDraft({ displayName })}
            disabled={action.busy}
            visual="route"
          />
          {!draft.id ? (
            <AdminField
              label="登录名（手机号或邮箱）"
              value={draft.loginName}
              onChangeText={(loginName) => updateDraft({ loginName })}
              disabled={action.busy}
              visual="route"
            />
          ) : null}
          {draft.role === 'store_manager' ? (
            <AdminSelect
              label="门店"
              value={draft.siteId}
              onChange={(siteId) => updateDraft({ siteId })}
              options={resource.data.sites.map((site) => ({
                value: site.id,
                label: `${site.code} · ${site.name}${site.active ? '' : '（已停用）'}`,
              }))}
              disabled={action.busy}
            />
          ) : null}
          {!draft.id ? (
            <AdminField
              label="初始密码（至少 8 位）"
              value={draft.password}
              onChangeText={(password) => updateDraft({ password })}
              password
              disabled={action.busy}
              visual="route"
            />
          ) : null}
        </MobileBottomSheet>
      ) : null}
      {resetUser ? (
        <MobileBottomSheet
          title={`重置密码：${resetUser.displayName}`}
          error={action.error}
          busy={action.busy}
          onClose={closeReset}
          actions={
            <>
              <MobileButton
                disabled={action.busy}
                onPress={closeReset}
                style={styles.sheetAction}
                variant="secondary"
              >
                取消重置
              </MobileButton>
              <MobileButton
                disabled={newPassword.length < 8}
                loading={action.busy}
                onPress={resetPassword}
                style={styles.sheetAction}
              >
                确认重置密码
              </MobileButton>
            </>
          }
        >
          <AdminField
            label="新密码（至少 8 位）"
            value={newPassword}
            onChangeText={setNewPassword}
            password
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
  details: { gap: tokens.mobileSpace.xs },
  sheetAction: { flex: 1, minWidth: 0 },
} satisfies Record<string, ViewStyle>;
