import { useState } from 'react';
import { Link } from 'expo-router';
import { LockKeyhole, UserRound } from 'lucide-react-native';
import { api, ApiError, userFacingError } from '../../lib/api';
import { ErrorBanner } from './error-banner';
import { PrimaryButton } from './primary-button';
import type { Session } from './session';
import { AuthField, AuthLayout, authStyles, authSubmitStyle } from './auth-form';
import { MobileTextLink } from './mobile-text-link';
import {
  DevTestAccounts,
  devTestAccounts,
  devTestPassword,
  showDevTestAccounts,
} from './dev-test-accounts';
import tokens from '../../mobile-tokens.json';

const fieldIconColor = tokens.mobile.mutedForeground;

export function LoginScreen({
  onLogin,
  initialError = null,
}: {
  onLogin: (session: Session) => void;
  initialError?: string | null;
}) {
  // 开发环境预填店长测试账号，生产包里为空
  const [email, setEmail] = useState<string>(
    showDevTestAccounts ? devTestAccounts[0].loginName : '',
  );
  const [password, setPassword] = useState(
    showDevTestAccounts ? devTestPassword : '',
  );
  const [organizations, setOrganizations] = useState<
    { id: string; name: string }[]
  >([]);
  const [error, setError] = useState<string | null>(initialError);
  const [loading, setLoading] = useState(false);

  async function submit(orgId?: string) {
    setLoading(true);
    setError(null);
    try {
      const response = await api.login(email.trim(), password, orgId);
      if ('organizations' in response) {
        setOrganizations(response.organizations);
        return;
      }
      onLogin(response);
    } catch (cause) {
      setError(
        cause instanceof ApiError && cause.status === 401
          ? '登录名或密码错误。'
          : userFacingError(cause),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="登录" description="使用账号进入门店巡检">
      <AuthField
        label="登录名"
        autoCapitalize="none"
        placeholder="邮箱或手机号"
        leadingIcon={<UserRound color={fieldIconColor} size={18} />}
        onChangeText={(value) => {
          setEmail(value);
          setOrganizations([]);
        }}
        value={email}
      />
      <AuthField
        label="密码"
        placeholder="请输入密码"
        leadingIcon={<LockKeyhole color={fieldIconColor} size={18} />}
        onChangeText={(value) => {
          setPassword(value);
          setOrganizations([]);
        }}
        secureTextEntry
        value={password}
      />
      <ErrorBanner message={error} />
      {organizations.length > 0 ? (
        organizations.map((org) => (
          <PrimaryButton
            key={org.id}
            disabled={loading}
            onPress={() => void submit(org.id)}
            variant="secondary"
          >
            {org.name}
          </PrimaryButton>
        ))
      ) : (
        <PrimaryButton
          loading={loading}
          onPress={() => void submit()}
          style={authSubmitStyle}
          testID="login-button"
        >
          {loading ? '登录中…' : '登录'}
        </PrimaryButton>
      )}
      <Link
        href={{
          pathname: '/forgot-password',
          params: { loginName: email.trim() },
        }}
        asChild
      >
        <MobileTextLink style={authStyles.link} testID="forgot-password-link">
          忘记密码？
        </MobileTextLink>
      </Link>
      <DevTestAccounts
        activeLoginName={email.trim()}
        onPick={(loginName, demoPassword) => {
          setEmail(loginName);
          setPassword(demoPassword);
          setOrganizations([]);
          setError(null);
        }}
      />
    </AuthLayout>
  );
}
