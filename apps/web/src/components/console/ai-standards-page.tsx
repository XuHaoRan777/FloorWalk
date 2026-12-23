import { useCallback, useEffect, useState } from 'react';
import {
  CircleCheck,
  FileText,
  LoaderCircle,
  Plus,
  RotateCcw,
  Save,
} from 'lucide-react';
import type { AiStandard } from '@libs/shared';
import { Button } from '@/components/ui/button';
import {
  createAdminAiStandard,
  getAdminAiStandards,
  updateAdminAiStandard,
} from '@/lib/api/admin';
import { ErrorBanner } from './error-banner';
import { getErrorMessage } from './helpers';
import { EmptyIllustration } from './empty-illustration';
import { PageHeader } from './page-header';

export function AiStandardsPage() {
  const [standards, setStandards] = useState<AiStandard[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [name, setName] = useState('');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const select = useCallback((standard: AiStandard) => {
    setSelectedId(standard.id);
    setName(standard.name);
    setPrompt(standard.prompt);
    setIsNew(false);
    setError('');
    setNotice('');
  }, []);
  const load = useCallback(() => {
    setLoading(true);
    setError('');
    void getAdminAiStandards()
      .then((all) => {
        setStandards(all);
        if (all[0]) select(all[0]);
      })
      .catch((reason: unknown) => setError(getErrorMessage(reason)))
      .finally(() => setLoading(false));
  }, [select]);
  useEffect(() => load(), [load]);
  const save = async () => {
    if (!name.trim()) {
      setError('请输入标准名称。');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const saved = isNew
        ? await createAdminAiStandard({ name, prompt })
        : await updateAdminAiStandard(selectedId!, { name, prompt });
      setStandards((all) =>
        all.some((standard) => standard.id === saved.id)
          ? all.map((standard) => (standard.id === saved.id ? saved : standard))
          : [...all, saved],
      );
      select(saved);
      setNotice('审核标准已保存。');
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  };
  const startNew = () => {
    setSelectedId(null);
    setName('');
    setPrompt('');
    setIsNew(true);
    setError('');
    setNotice('');
  };
  // 刷新保留列表与编辑区，只在页头提示（与模板页同口径）。
  const refreshing = loading && standards.length > 0;
  const nameInvalid = Boolean(error && !name.trim());
  return (
    <section className="fw-board fw-config" aria-busy={loading || busy}>
      <PageHeader
        title="AI 审核标准"
        description="巡检配置"
        actions={
          <>
            {refreshing && (
              <span className="fw-board__refreshing" role="status">
                <LoaderCircle className="animate-spin" aria-hidden="true" />
                正在加载审核标准…
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              disabled={loading || busy}
              onClick={load}
            >
              <RotateCcw aria-hidden="true" />
              刷新
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={loading || busy}
              onClick={startNew}
            >
              <Plus aria-hidden="true" />
              新建标准
            </Button>
          </>
        }
      />
      <div id="standard-error">
        <ErrorBanner message={error} />
      </div>
      <p
        role="status"
        className="fw-notice fw-config-notice"
        data-busy={busy || undefined}
        data-empty={!busy && !notice ? true : undefined}
      >
        {busy ? (
          <LoaderCircle className="animate-spin" aria-hidden="true" />
        ) : notice ? (
          <CircleCheck aria-hidden="true" />
        ) : null}
        {busy ? '正在保存审核标准…' : notice}
      </p>
      {loading && standards.length === 0 ? (
        <p role="status" className="fw-state">
          <LoaderCircle className="animate-spin" aria-hidden="true" />
          正在加载审核标准…
        </p>
      ) : standards.length === 0 && !isNew ? (
        error ? null : (
          <div className="fw-state fw-state--illustrated">
            <EmptyIllustration name="template" />
            <FileText aria-hidden="true" />
            <p>暂无审核标准</p>
          </div>
        )
      ) : (
        <div className="fw-config-split">
          {standards.length > 0 && (
            <div className="fw-config-list">
              <ul className="fw-config-list__items">
                {standards.map((standard) => (
                  <li key={standard.id}>
                    <button
                      type="button"
                      disabled={busy || loading}
                      aria-pressed={selectedId === standard.id && !isNew}
                      onClick={() => select(standard)}
                      className="fw-config-list__item"
                    >
                      <span>{standard.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {(selectedId || isNew) && (
            <div className="fw-config-editor">
              <form
                className="fw-config-editor__form"
                onSubmit={(event) => {
                  event.preventDefault();
                  void save();
                }}
                aria-describedby={error ? 'standard-error' : undefined}
              >
                <fieldset disabled={busy}>
                  <label className="fw-config-form__field">
                    标准名称
                    <input
                      required
                      aria-invalid={nameInvalid}
                      aria-describedby={error ? 'standard-error' : undefined}
                      className="fw-input"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                    />
                  </label>
                  <label className="fw-config-form__field">
                    提示词
                    <textarea
                      rows={12}
                      required
                      maxLength={4000}
                      aria-describedby="standard-prompt-help"
                      className="fw-input fw-standard-prompt"
                      value={prompt}
                      onChange={(event) => setPrompt(event.target.value)}
                    />
                  </label>
                  <p id="standard-prompt-help" className="fw-config-help">
                    填写 1～4000 字审核要求，模板可选用此标准。
                  </p>
                  <div className="fw-config-actions">
                    <Button type="submit">
                      <Save aria-hidden="true" />
                      {isNew ? '创建标准' : '保存修改'}
                    </Button>
                    {isNew && (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                          if (standards[0]) select(standards[0]);
                          else {
                            setIsNew(false);
                            setSelectedId(null);
                          }
                        }}
                      >
                        取消
                      </Button>
                    )}
                  </div>
                </fieldset>
              </form>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
