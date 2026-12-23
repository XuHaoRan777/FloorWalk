import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, ApiError, userFacingError } from '../../lib/api';
import { ErrorBanner } from './error-banner';
import { MobileText } from './manager-ui';
import { MobileBackRow } from './mobile-back-row';
import { MobilePageHeading } from './mobile-page-heading';
import { MobileTextInput } from './mobile-text-field';
import { PrimaryButton } from './primary-button';
import tokens from '../../mobile-tokens.json';

type Field = 'current' | 'new' | 'confirm';
type FormError = { field: Field | null; message: string };

// FW-053 裁决 #3：二级页顶栏（返回行在上、标题在下，无品牌行），写法同巡检聊天 `chat/[id]`。
// 主动改密（帧 739:339）有左上返回；首次登录强制改密（帧 767:3015）无返回、标题下加说明
// （裁决 #8 的「修改密码返回与强制改密说明」，step4.md 第六批对照表两行均记「步骤五补」，文字已批）。
// 错误挂对应字段（帧 767:2922/2891/2953，figma.md「表单状态规则」第 1 条），其余接口错误仍用页级横幅。
export function ChangePasswordScreen({
  onChanged,
  onBack,
  forced = false,
}: {
  onChanged: () => void;
  onBack?: () => void;
  forced?: boolean;
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<FormError | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (newPassword.length < 8) {
      setError({ field: 'new', message: '新密码至少需要 8 位。' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setError({ field: 'confirm', message: '两次输入的新密码不一致。' });
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.changePassword({ currentPassword, newPassword });
      onChanged();
    } catch (cause) {
      setError(
        cause instanceof ApiError && cause.status === 401
          ? { field: 'current', message: '当前密码错误。' }
          : { field: null, message: userFacingError(cause) },
      );
    } finally {
      setBusy(false);
    }
  }

  const fieldError = (field: Field) =>
    error?.field === field ? error.message : undefined;

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={styles.screen}
      testID="change-password-screen"
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          {onBack ? (
            <MobileBackRow
              accessibilityLabel="返回上级页面"
              label="返回"
              onPress={onBack}
            />
          ) : null}
          <MobilePageHeading
            title="修改密码"
            subtitle={forced ? '首次登录需要先修改密码' : undefined}
          />
        </View>
        <View style={styles.form}>
          <PasswordField
            autoComplete="current-password"
            error={fieldError('current')}
            label="当前密码"
            value={currentPassword}
            onChangeText={setCurrentPassword}
          />
          <PasswordField
            autoComplete="new-password"
            error={fieldError('new')}
            label="新密码"
            value={newPassword}
            onChangeText={setNewPassword}
          />
          <PasswordField
            autoComplete="new-password"
            error={fieldError('confirm')}
            label="确认新密码"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />
          <ErrorBanner message={error?.field === null ? error.message : null} />
          <PrimaryButton
            loading={busy}
            onPress={() => void submit()}
            style={styles.submit}
          >
            {busy ? '保存中…' : '保存新密码'}
          </PrimaryButton>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function PasswordField({
  label,
  value,
  onChangeText,
  error,
  autoComplete,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  autoComplete: TextInputProps['autoComplete'];
}) {
  return (
    <View style={styles.field}>
      <MobileText role="fixed" size="sm" style={styles.label}>
        {label}
      </MobileText>
      <MobileTextInput
        accessibilityLabel={label}
        autoComplete={autoComplete}
        error={error}
        onChangeText={onChangeText}
        secureTextEntry
        value={value}
      />
    </View>
  );
}

// 尺寸按帧 739:339 量：页边 20，字段标签 12 SemiBold、标签与输入框间 8、字段间 12，
// 输入框 48 高，最后一个字段到主按钮 20，主按钮 44 高通栏。
const styles = StyleSheet.create({
  screen: { backgroundColor: tokens.mobile.background, flex: 1 },
  content: {
    paddingBottom: tokens.mobileSpace.xxxl,
    paddingHorizontal: tokens.mobileSpace.xl,
  },
  header: {
    gap: tokens.mobileSpace.sm,
    paddingTop: tokens.mobileSpace.md,
  },
  form: {
    gap: tokens.mobileSpace.md,
    marginTop: tokens.mobileSpace.display,
  },
  field: { gap: tokens.mobileSpace.sm },
  label: { fontFamily: tokens.font.sans.semibold, fontWeight: '600' },
  submit: { marginTop: tokens.mobileSpace.sm },
});
