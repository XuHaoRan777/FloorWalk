import { useCallback, useEffect, useState } from 'react';
import { LoaderCircle, Plus, RotateCcw, UserRound } from 'lucide-react';
import type { AdminSite, AdminUser } from '@libs/shared';
import { Button } from '@/components/ui/button';
import { getAdminSites } from '@/lib/api/admin';
import {
  createAdminUser,
  getAdminUsers,
  resetAdminUserPassword,
  updateAdminUser,
} from '@/lib/api/users';
import { ErrorBanner } from './error-banner';
import { getErrorMessage } from './helpers';
import { roleLabel } from './labels';
import { PageHeader } from './page-header';
import { StatusTag, type StatusTone } from './status-tag';

// 三态同时以文字与语义色表达（L-12）：已停用危险、待首次改密警告、启用成功。
function userTone(user: AdminUser): StatusTone {
  if (user.disabled) return 'danger';
  if (user.mustChangePassword) return 'warning';
  return 'success';
}

export function UsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [sites, setSites] = useState<AdminSite[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loginName, setLoginName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [siteId, setSiteId] = useState('');
  const [password, setPassword] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editingSiteId, setEditingSiteId] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    void Promise.all([getAdminUsers(), getAdminSites()])
      .then(([nextUsers, nextSites]) => {
        setUsers(nextUsers);
        setSites(nextSites);
        setSiteId((current) => current || nextSites[0]?.id || '');
      })
      .catch((reason: unknown) => setError(getErrorMessage(reason)))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => load(), [load]);

  const create = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const created = await createAdminUser({
        loginName: loginName.trim(),
        displayName: displayName.trim(),
        role: 'store_manager',
        siteId,
        password,
      });
      setUsers((current) =>
        [...current, created].sort((a, b) =>
          a.displayName.localeCompare(b.displayName),
        ),
      );
      setLoginName('');
      setDisplayName('');
      setPassword('');
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  };

  const saveUser = async (user: AdminUser) => {
    setBusy(true);
    setError('');
    try {
      const updated = await updateAdminUser(user.id, {
        displayName: editingName.trim(),
        ...(user.role === 'store_manager' ? { siteId: editingSiteId } : {}),
      });
      setUsers((current) =>
        current.map((entry) => (entry.id === updated.id ? updated : entry)),
      );
      setEditingId(null);
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  };

  const toggleDisabled = async (user: AdminUser) => {
    const action = user.disabled ? '重新启用' : '停用';
    if (!window.confirm(`确定${action}「${user.displayName}」吗？`)) return;
    setBusy(true);
    setError('');
    try {
      const updated = await updateAdminUser(user.id, {
        disabled: !user.disabled,
      });
      setUsers((current) =>
        current.map((entry) => (entry.id === updated.id ? updated : entry)),
      );
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async (user: AdminUser) => {
    const nextPassword = window.prompt(
      `为 ${user.displayName} 设置初始密码（至少 8 位）`,
    );
    if (nextPassword === null) return;
    if (nextPassword.length < 8) {
      setError('新密码至少需要 8 位。');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await resetAdminUserPassword(user.id, { password: nextPassword });
      setUsers((current) =>
        current.map((entry) =>
          entry.id === user.id ? { ...entry, mustChangePassword: true } : entry,
        ),
      );
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  };

  // 刷新保留已有表格，只在页头提示（与 FW-060 看板同口径）。
  const refreshing = loading && users.length > 0;
  return (
    <section
      className="fw-board fw-config fw-users"
      aria-busy={loading || undefined}
    >
      <PageHeader
        title="人员管理"
        description="人员与权限"
        actions={
          <>
            {refreshing && (
              <span className="fw-board__refreshing" role="status">
                <LoaderCircle className="animate-spin" aria-hidden="true" />
                正在加载账号…
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={load}
              disabled={loading}
            >
              <RotateCcw aria-hidden="true" />
              刷新
            </Button>
          </>
        }
      />
      <ErrorBanner message={error} />
      <form onSubmit={create} className="fw-user-form fw-config-form">
        <label className="fw-config-form__field">
          昵称
          <input
            className="fw-input"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            required
          />
        </label>
        <label className="fw-config-form__field">
          登录名（手机号或邮箱）
          <input
            className="fw-input"
            value={loginName}
            onChange={(event) => setLoginName(event.target.value)}
            required
          />
        </label>
        <label className="fw-config-form__field">
          门店
          <select
            className="fw-input"
            value={siteId}
            onChange={(event) => setSiteId(event.target.value)}
            required
          >
            {sites.map((site) => (
              <option key={site.id} value={site.id}>
                {site.code} · {site.name}
              </option>
            ))}
          </select>
        </label>
        <label className="fw-config-form__field">
          初始密码
          <input
            className="fw-input"
            type="password"
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        <Button
          type="submit"
          disabled={busy || loading || !siteId}
          aria-busy={busy || undefined}
        >
          <Plus aria-hidden="true" />
          创建店长
        </Button>
      </form>
      {loading && users.length === 0 ? (
        <p className="fw-state" role="status">
          <LoaderCircle className="animate-spin" aria-hidden="true" />
          正在加载账号…
        </p>
      ) : error && users.length === 0 ? null : users.length === 0 ? (
        <div className="fw-state">
          <UserRound aria-hidden="true" />
          <p>暂无账号</p>
        </div>
      ) : (
        <div className="fw-board-table fw-config-table">
          <div className="overflow-x-auto">
            <table className="fw-data-table fw-users-table min-w-[48rem]">
              <thead>
                <tr>
                  <th>昵称</th>
                  <th>登录名</th>
                  <th>角色</th>
                  <th>门店</th>
                  <th>状态</th>
                  <th className="text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} data-inactive={user.disabled || undefined}>
                    <td className="fw-config-table__wrap">
                      {editingId === user.id ? (
                        <input
                          aria-label={`昵称 ${user.loginName}`}
                          className="fw-input fw-config-table__input"
                          value={editingName}
                          onChange={(event) =>
                            setEditingName(event.target.value)
                          }
                        />
                      ) : (
                        <span className="fw-config-table__name">
                          {user.displayName}
                        </span>
                      )}
                    </td>
                    <td className="fw-config-table__wrap fw-config-table__login">
                      {user.loginName}
                    </td>
                    <td>{roleLabel[user.role]}</td>
                    <td className="fw-config-table__wrap">
                      {editingId === user.id &&
                      user.role === 'store_manager' ? (
                        <select
                          aria-label={`门店 ${user.loginName}`}
                          className="fw-input fw-config-table__input"
                          value={editingSiteId}
                          onChange={(event) =>
                            setEditingSiteId(event.target.value)
                          }
                        >
                          {sites.map((site) => (
                            <option key={site.id} value={site.id}>
                              {site.code} · {site.name}
                            </option>
                          ))}
                        </select>
                      ) : user.site ? (
                        `${user.site.code} · ${user.site.name}`
                      ) : (
                        <span className="fw-board-table__none">—</span>
                      )}
                    </td>
                    <td>
                      <StatusTag tone={userTone(user)}>
                        {user.disabled
                          ? '已停用'
                          : user.mustChangePassword
                            ? '待首次改密'
                            : '启用'}
                      </StatusTag>
                    </td>
                    <td>
                      <div className="fw-config-table__actions">
                        {editingId === user.id ? (
                          <>
                            <Button
                              size="sm"
                              disabled={
                                busy ||
                                !editingName.trim() ||
                                (user.role === 'store_manager' &&
                                  !editingSiteId)
                              }
                              onClick={() => void saveUser(user)}
                            >
                              保存
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setEditingId(null)}
                            >
                              取消
                            </Button>
                          </>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => {
                              setEditingId(user.id);
                              setEditingName(user.displayName);
                              setEditingSiteId(user.site?.id ?? '');
                            }}
                          >
                            编辑
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => void resetPassword(user)}
                        >
                          重置密码
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className={
                            user.disabled
                              ? undefined
                              : 'fw-config-table__danger'
                          }
                          disabled={busy}
                          onClick={() => void toggleDisabled(user)}
                        >
                          {user.disabled ? '重新启用' : '停用'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
