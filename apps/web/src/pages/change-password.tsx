import { FormEvent, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { KeyRound, LoaderCircle } from 'lucide-react';
import { ApiError, changePassword, readSession, writeSession } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { AuthFrame } from '@/components/layout/auth-frame';
import { ErrorBanner } from '@/components/console/error-banner';

export function ChangePasswordPage() {
  const navigate = useNavigate();
  const session = readSession();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('两次输入的新密码不一致。');
      return;
    }
    setBusy(true);
    setError('');
    void changePassword({ currentPassword, newPassword })
      .then(() => {
        if (session)
          writeSession({
            ...session,
            user: { ...session.user, mustChangePassword: false },
          });
        void navigate({ to: '/console', replace: true });
      })
      .catch((reason: unknown) =>
        setError(
          reason instanceof ApiError
            ? reason.message
            : '修改密码失败，请重试。',
        ),
      )
      .finally(() => setBusy(false));
  };

  return (
    <AuthFrame
      title="修改密码"
      description={<p>验证当前密码后更新管理员账号密码。</p>}
    >
      <div className="fw-auth-body">
        <ErrorBanner message={error} />
        <form onSubmit={submit} className="fw-auth-form">
          <label className="fw-auth-field">
            当前密码
            <input
              autoComplete="current-password"
              className="fw-input"
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
            />
          </label>
          <label className="fw-auth-field">
            新密码
            <input
              autoComplete="new-password"
              className="fw-input"
              type="password"
              minLength={8}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
            />
          </label>
          <label className="fw-auth-field">
            确认新密码
            <input
              autoComplete="new-password"
              className="fw-input"
              type="password"
              minLength={8}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
          </label>
          <Button
            type="submit"
            size="lg"
            disabled={busy}
            aria-busy={busy || undefined}
          >
            {busy ? (
              <LoaderCircle className="animate-spin" aria-hidden="true" />
            ) : (
              <KeyRound aria-hidden="true" />
            )}
            {busy ? '正在保存…' : '保存新密码'}
          </Button>
        </form>
      </div>
    </AuthFrame>
  );
}
