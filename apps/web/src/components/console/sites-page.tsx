import { useCallback, useEffect, useState } from 'react';
import { LoaderCircle, Plus, RotateCcw, Save, Store } from 'lucide-react';
import type { AdminSite, Site } from '@libs/shared';
import { Button } from '@/components/ui/button';
import {
  createAdminSite,
  getAdminSites,
  updateAdminSite,
} from '@/lib/api/admin';
import { getErrorMessage } from './helpers';
import { ErrorBanner } from './error-banner';
import { EmptyIllustration } from './empty-illustration';
import { PageHeader } from './page-header';
import { StatusTag } from './status-tag';

export function SitesPage() {
  const [sites, setSites] = useState<AdminSite[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    void getAdminSites()
      .then(setSites)
      .catch((reason: unknown) => setError(getErrorMessage(reason)))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => load(), [load]);

  const create = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const created = await createAdminSite({ code, name });
      setSites((current) =>
        [...current, { ...created, storeManagers: [] }].sort((a, b) =>
          a.code.localeCompare(b.code),
        ),
      );
      setCode('');
      setName('');
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  };

  const saveName = async (site: Site) => {
    setBusy(true);
    setError('');
    try {
      const updated = await updateAdminSite(site.id, { name: editingName });
      setSites((current) =>
        current.map((item) =>
          item.id === updated.id ? { ...item, ...updated } : item,
        ),
      );
      setEditingId(null);
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (site: Site) => {
    if (
      site.active &&
      !window.confirm(`确定停用「${site.name}」吗？店长将不能新建巡检。`)
    )
      return;
    setBusy(true);
    setError('');
    try {
      const updated = await updateAdminSite(site.id, { active: !site.active });
      setSites((current) =>
        current.map((item) =>
          item.id === updated.id ? { ...item, ...updated } : item,
        ),
      );
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  };

  // 刷新保留已有表格，只在页头提示（与 FW-060 看板同口径）。
  const refreshing = loading && sites.length > 0;
  return (
    <section
      className="fw-board fw-config fw-sites"
      aria-busy={loading || undefined}
    >
      <PageHeader
        title="门店"
        description="门店配置"
        actions={
          <>
            {refreshing && (
              <span className="fw-board__refreshing" role="status">
                <LoaderCircle className="animate-spin" aria-hidden="true" />
                正在加载门店…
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
      <form onSubmit={create} className="fw-site-form fw-config-form">
        <label className="fw-config-form__field">
          门店编码
          <input
            className="fw-input"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            required
          />
        </label>
        <label className="fw-config-form__field">
          门店名称
          <input
            className="fw-input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
        </label>
        <Button
          type="submit"
          disabled={busy || !code.trim() || !name.trim()}
          aria-busy={busy || undefined}
        >
          <Plus aria-hidden="true" />
          新建门店
        </Button>
      </form>
      {loading && sites.length === 0 ? (
        <p className="fw-state" role="status">
          <LoaderCircle className="animate-spin" aria-hidden="true" />
          正在加载门店…
        </p>
      ) : error && sites.length === 0 ? null : sites.length === 0 ? (
        <div className="fw-state fw-state--illustrated">
          <EmptyIllustration name="template" />
          <Store aria-hidden="true" />
          <p>暂无门店</p>
        </div>
      ) : (
        <div className="fw-board-table fw-config-table">
          <div className="overflow-x-auto">
            <table className="fw-data-table min-w-[42rem]">
              <thead>
                <tr>
                  <th>编码</th>
                  <th>名称</th>
                  <th>状态</th>
                  <th>店长</th>
                  <th className="text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {sites.map((site) => (
                  <tr key={site.id} data-inactive={!site.active || undefined}>
                    <td className="fw-config-table__code">{site.code}</td>
                    <td className="fw-config-table__wrap">
                      {editingId === site.id ? (
                        <input
                          aria-label={`门店名称 ${site.code}`}
                          className="fw-input fw-config-table__input"
                          value={editingName}
                          onChange={(event) =>
                            setEditingName(event.target.value)
                          }
                        />
                      ) : (
                        <span className="fw-config-table__name">
                          {site.name}
                        </span>
                      )}
                    </td>
                    <td>
                      <StatusTag tone={site.active ? 'success' : 'danger'}>
                        {site.active ? '启用' : '已停用'}
                      </StatusTag>
                    </td>
                    <td className="fw-config-table__wrap">
                      {site.storeManagers.length > 0 ? (
                        site.storeManagers
                          .map((manager) => manager.displayName)
                          .join('、')
                      ) : (
                        <span className="fw-board-table__none">暂无店长</span>
                      )}
                    </td>
                    <td>
                      <div className="fw-config-table__actions">
                        {editingId === site.id ? (
                          <>
                            <Button
                              size="sm"
                              onClick={() => void saveName(site)}
                              disabled={busy || !editingName.trim()}
                            >
                              <Save aria-hidden="true" />
                              保存名称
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
                            onClick={() => {
                              setEditingId(site.id);
                              setEditingName(site.name);
                            }}
                          >
                            改名
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          className={
                            site.active ? 'fw-config-table__danger' : undefined
                          }
                          onClick={() => void toggleActive(site)}
                          disabled={busy}
                        >
                          {site.active ? '停用' : '重新启用'}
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
