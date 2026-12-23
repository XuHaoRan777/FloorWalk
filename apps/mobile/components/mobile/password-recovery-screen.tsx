import { useState } from 'react';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { emailSchema, loginNameSchema } from '@libs/shared';
import { api, userFacingError } from '../../lib/api';
import { ErrorBanner } from './error-banner';
import { PrimaryButton } from './primary-button';
import { AuthField, AuthLayout, authStyles, authSubmitStyle } from './auth-form';
import { MobileText } from './manager-ui';
import { MobileTextLink } from './mobile-text-link';
import tokens from '../../mobile-tokens.json';

type RecoveryStep = 'request' | 'verify' | 'organization' | 'password' | 'done';

export function PasswordRecoveryScreen() {
  const router = useRouter();
  const { loginName } = useLocalSearchParams<{ loginName?: string }>();
  const [email, setEmail] = useState(loginName ?? '');
  const [code, setCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [organizations, setOrganizations] = useState<
    { id: string; name: string }[]
  >([]);
  const [orgId, setOrgId] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<RecoveryStep>('request');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  async function requestCode() {
    if (!emailSchema.safeParse(email.trim()).success) {
      setError(null);
      setEmailError(
        loginNameSchema.safeParse(email.trim()).success
          ? '店长忘记密码，请联系商家管理员重置。'
          : '请输入管理员邮箱。',
      );
      return;
    }
    setLoading(true);
    setError(null);
    setEmailError(undefined);
    try {
      const response = await api.requestPasswordRecoveryCode(email.trim());
      setMessage(response.message);
      setStep('verify');
    } catch (cause) {
      setError(userFacingError(cause));
    } finally {
      setLoading(false);
    }
  }

  async function verifyCode() {
    setLoading(true);
    setError(null);
    try {
      const response = await api.verifyPasswordRecoveryCode(
        email.trim(),
        code.trim(),
      );
      setResetToken(response.resetToken);
      setOrganizations(response.organizations);
      if (response.organizations.length === 1) {
        setOrgId(response.organizations[0].id);
        setStep('password');
      } else {
        setStep('organization');
      }
    } catch (cause) {
      setError(userFacingError(cause));
    } finally {
      setLoading(false);
    }
  }

  async function resetPassword() {
    setLoading(true);
    setError(null);
    try {
      await api.resetPasswordRecovery({ resetToken, orgId, password });
      setStep('done');
    } catch (cause) {
      setError(userFacingError(cause));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title={step === 'done' ? '密码已更新' : '找回密码'}
      description="管理员可通过邮箱验证码重设密码。店长忘记密码，请联系商家管理员重置。"
    >
      {step === 'request' ? (
        <>
          <AuthField
            label="管理员邮箱或店长登录名"
            autoCapitalize="none"
            autoComplete="email"
            error={emailError}
            keyboardType="email-address"
            onChangeText={setEmail}
            testID="recovery-email"
            value={email}
          />
          <ErrorBanner message={error} />
          <PrimaryButton
            disabled={!email.trim()}
            loading={loading}
            onPress={() => void requestCode()}
            style={authSubmitStyle}
            testID="recovery-request-code"
          >
            {loading ? '正在发送…' : '发送验证码'}
          </PrimaryButton>
        </>
      ) : null}

      {step === 'verify' ? (
        <>
          <View style={styles.context}>
            <MobileText selectable size="base">
              {email.trim()}
            </MobileText>
            <MobileText size="base" tone="muted">
              {message}
            </MobileText>
          </View>
          <AuthField
            label="邮箱验证码"
            autoComplete="one-time-code"
            keyboardType="number-pad"
            maxLength={6}
            onChangeText={setCode}
            testID="recovery-code"
            value={code}
          />
          <ErrorBanner message={error} />
          <PrimaryButton
            disabled={!/^\d{6}$/.test(code.trim())}
            loading={loading}
            onPress={() => void verifyCode()}
            style={authSubmitStyle}
            testID="recovery-verify-code"
          >
            {loading ? '正在验证…' : '验证邮箱'}
          </PrimaryButton>
        </>
      ) : null}

      {step === 'organization' ? (
        <>
          <MobileText role="fixed" size="base" tone="muted">
            请选择要重设密码的商家。
          </MobileText>
          {organizations.map((organization) => (
            <PrimaryButton
              key={organization.id}
              disabled={loading}
              onPress={() => {
                setOrgId(organization.id);
                setStep('password');
              }}
              testID={`recovery-org-${organization.id}`}
              variant="secondary"
            >
              {organization.name}
            </PrimaryButton>
          ))}
          <ErrorBanner message={error} />
        </>
      ) : null}

      {step === 'password' ? (
        <>
          {organizations.length > 1 ? (
            <MobileText size="base">
              {organizations.find((organization) => organization.id === orgId)
                ?.name ?? ''}
            </MobileText>
          ) : null}
          <AuthField
            label="新密码"
            autoComplete="new-password"
            onChangeText={setPassword}
            secureTextEntry
            testID="recovery-new-password"
            value={password}
          />
          <ErrorBanner message={error} />
          <PrimaryButton
            disabled={password.length < 8 || !orgId}
            loading={loading}
            onPress={() => void resetPassword()}
            style={authSubmitStyle}
            testID="recovery-reset-password"
          >
            {loading ? '正在更新…' : '更新密码'}
          </PrimaryButton>
        </>
      ) : null}

      {step === 'done' ? (
        <>
          <MobileText role="fixed" size="base" tone="muted">
            你可以使用新密码重新登录。
          </MobileText>
          <PrimaryButton
            onPress={() => router.replace('/')}
            style={authSubmitStyle}
            testID="recovery-return-login"
          >
            返回登录
          </PrimaryButton>
        </>
      ) : null}

      {step !== 'done' ? (
        <Link href="/" asChild>
          <MobileTextLink style={authStyles.link} testID="recovery-back-login">
            返回登录
          </MobileTextLink>
        </Link>
      ) : null}
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  context: { gap: tokens.mobileSpace.xs },
});
