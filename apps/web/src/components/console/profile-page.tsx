import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import {
  Camera,
  CircleAlert,
  CircleCheck,
  KeyRound,
  LoaderCircle,
  Save,
  UserRound,
} from 'lucide-react';
import {
  avatarMimeTypes,
  maxAvatarSizeBytes,
  updateMeRequestSchema,
  type CurrentUser,
} from '@libs/shared';
import { Button } from '@/components/ui/button';
import { getMe, updateMe, uploadAvatar } from '@/lib/api/auth';
import { ErrorBanner } from './error-banner';
import { getErrorMessage } from './helpers';
import { PageHeader } from './page-header';
import { roleLabel } from './labels';

export function ProfilePage({
  onUserChange,
}: {
  onUserChange: (user: CurrentUser) => void;
}) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<'name' | 'avatar' | null>(null);
  const [error, setError] = useState('');
  const [nameError, setNameError] = useState('');
  const [avatarError, setAvatarError] = useState('');
  const [message, setMessage] = useState('');
  const imageInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    void getMe()
      .then((next) => {
        if (!active) return;
        setUser(next);
        setDisplayName(next.displayName);
        onUserChange(next);
      })
      .catch((reason: unknown) => {
        if (active) setError(getErrorMessage(reason));
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [onUserChange]);

  const refreshUser = async () => {
    const next = await getMe();
    setUser(next);
    setDisplayName(next.displayName);
    onUserChange(next);
  };

  const saveName = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setError('');
    const input = updateMeRequestSchema.safeParse({ displayName });
    if (!input.success) {
      setNameError('昵称请输入 1～30 字。');
      return;
    }
    setNameError('');
    setBusy('name');
    try {
      await updateMe(input.data);
      await refreshUser();
      setMessage('昵称已保存。');
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(null);
    }
  };

  const changeAvatar = async (file: File | undefined) => {
    if (!file) return;
    setMessage('');
    setError('');
    setAvatarError('');
    if (!avatarMimeTypes.some((mime) => mime === file.type)) {
      setAvatarError('头像仅支持 JPEG 或 PNG 图片。');
      return;
    }
    if (file.size > maxAvatarSizeBytes) {
      setAvatarError('头像不能超过 2 MB。');
      return;
    }
    setBusy('avatar');
    try {
      await uploadAvatar(file);
      await refreshUser();
      setMessage('头像已更新。');
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(null);
    }
  };

  return (
    <section
      className="fw-board fw-config fw-profile"
      aria-busy={loading || busy !== null}
    >
      <PageHeader title="账户设置" description="个人资料" />
      <ErrorBanner message={error} />
      {message && (
        <p role="status" className="fw-notice fw-config-notice">
          <CircleCheck aria-hidden="true" />
          {message}
        </p>
      )}
      {loading ? (
        <p role="status" className="fw-state">
          <LoaderCircle className="animate-spin" aria-hidden="true" />
          正在加载个人资料…
        </p>
      ) : user ? (
        <div className="fw-profile-card">
          <div className="fw-profile-avatar">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt="当前头像"
                className="fw-profile-avatar__image"
              />
            ) : (
              <div
                className="fw-profile-avatar__image"
                data-placeholder
                role="img"
                aria-label="尚未设置头像"
              >
                <UserRound aria-hidden="true" />
              </div>
            )}
            <div className="fw-profile-avatar__body">
              <input
                ref={imageInput}
                type="file"
                accept="image/jpeg,image/png"
                aria-label="选择头像"
                aria-describedby="profile-avatar-help profile-avatar-error"
                className="hidden"
                disabled={busy !== null}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  void changeAvatar(file);
                }}
              />
              <Button
                variant="outline"
                size="sm"
                disabled={busy !== null}
                aria-busy={busy === 'avatar' || undefined}
                onClick={() => imageInput.current?.click()}
                aria-describedby="profile-avatar-help profile-avatar-error"
              >
                {busy === 'avatar' ? (
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                ) : (
                  <Camera aria-hidden="true" />
                )}
                {busy === 'avatar' ? '正在上传…' : '改头像'}
              </Button>
              <p id="profile-avatar-help" className="fw-config-help">
                JPEG 或 PNG 图片，最大 2 MB。
              </p>
              <p
                id="profile-avatar-error"
                role="alert"
                className="fw-field-error fw-profile-error"
              >
                {avatarError && <CircleAlert aria-hidden="true" />}
                {avatarError}
              </p>
            </div>
          </div>
          {user.role === 'admin' && (
            <form onSubmit={saveName} className="fw-profile-name">
              <div className="fw-profile-name__row">
                <label className="fw-config-form__field">
                  昵称
                  <input
                    className="fw-input"
                    value={displayName}
                    onChange={(event) => {
                      setDisplayName(event.target.value);
                      setNameError('');
                    }}
                    minLength={1}
                    maxLength={30}
                    required
                    disabled={busy !== null}
                    aria-invalid={nameError ? true : undefined}
                    aria-describedby="profile-name-help profile-name-error"
                  />
                </label>
                <Button
                  type="submit"
                  disabled={busy !== null}
                  aria-busy={busy === 'name' || undefined}
                >
                  {busy === 'name' ? (
                    <LoaderCircle className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Save aria-hidden="true" />
                  )}
                  {busy === 'name' ? '正在保存…' : '保存昵称'}
                </Button>
              </div>
              <p id="profile-name-help" className="fw-config-help">
                昵称为 1～30 字。
              </p>
              <p
                id="profile-name-error"
                role="alert"
                className="fw-field-error fw-profile-error"
              >
                {nameError && <CircleAlert aria-hidden="true" />}
                {nameError}
              </p>
            </form>
          )}
          <dl className="fw-profile-facts">
            {user.role !== 'admin' && (
              <div>
                <dt>昵称</dt>
                <dd>{user.displayName}</dd>
              </div>
            )}
            <div>
              <dt>登录名（只读）</dt>
              <dd>{user.loginName}</dd>
            </div>
            <div>
              <dt>角色</dt>
              <dd>{roleLabel[user.role]}</dd>
            </div>
            {user.role === 'store_manager' && (
              <div>
                <dt>门店</dt>
                <dd data-empty={user.site ? undefined : true}>
                  {user.site
                    ? `${user.site.code} · ${user.site.name}`
                    : '未分配门店'}
                </dd>
              </div>
            )}
          </dl>
          <div className="fw-profile-card__footer">
            <Button variant="outline" size="sm" asChild>
              <Link to="/change-password">
                <KeyRound aria-hidden="true" />
                改密码
              </Link>
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
