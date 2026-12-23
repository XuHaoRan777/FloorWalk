import type { CurrentUser, User } from '@libs/shared';
import {
  Image as ImageIcon,
  KeyRound,
  LogOut,
  ShieldCheck,
  UserRound,
} from 'lucide-react-native';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ErrorBanner } from './error-banner';
import { MobileButton, MobileText } from './manager-ui';
import { ManagerProfileHeader } from './profile-header';
import {
  ProfileCard,
  ProfileField,
  ProfileHero,
  ProfileOption,
  ProfileSectionTitle,
  profileStyles,
} from './profile-presentation';
import tokens from '../../mobile-tokens.json';

type AvatarBusyState = 'avatar' | 'nickname' | null;

export function ManagerProfileScreen({
  profile,
  inspectionStats,
  current,
  loading,
  locked,
  busy,
  error,
  message,
  avatarFailed,
  avatarUploading,
  onAvatarError,
  refreshing,
  onRefresh,
  onChooseAvatar,
  onChangePassword,
  onLogout,
}: {
  profile: CurrentUser | null;
  inspectionStats: { completed: number; submitted: number; passed: number } | null;
  current: User;
  loading: boolean;
  locked: boolean;
  busy: AvatarBusyState;
  error: string | null;
  message: string | null;
  avatarFailed: boolean;
  avatarUploading: boolean;
  onAvatarError: () => void;
  refreshing: boolean;
  onRefresh: () => void;
  onChooseAvatar: () => void;
  onChangePassword: () => void;
  onLogout: () => void;
}) {
  const siteName = profile?.site?.name ?? (loading ? '加载中…' : '未绑定门店');

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ManagerProfileHeader managerName={current.displayName} />
      <ScrollView
        contentContainerStyle={styles.page}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            colors={[tokens.mobile.primary]}
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        }
      >
        {error ? (
          <View style={styles.feedback}>
            <ErrorBanner message={error} />
            <MobileButton
              disabled={busy !== null}
              onPress={onRefresh}
              style={styles.retry}
              variant="secondary"
            >
              重试
            </MobileButton>
          </View>
        ) : null}
        {message ? (
          <MobileText
            accessibilityRole="alert"
            size="sm"
            tone="success"
            style={styles.message}
          >
            {message}
          </MobileText>
        ) : null}
        <ProfileHero
          avatarUrl={profile?.avatarUrl ?? null}
          avatarFailed={avatarFailed}
          avatarUploading={avatarUploading}
          displayName={current.displayName}
          role="店长"
          context={siteName}
          hint={
            avatarFailed
              ? '头像加载失败'
              : profile
                ? '点击下方选项更换头像'
                : loading
                  ? '正在加载账号资料…'
                  : '账号资料暂不可用'
          }
          hintTone={avatarFailed ? 'danger' : 'muted'}
          onAvatarError={onAvatarError}
        />
        <ProfileCard style={styles.statsCard}>
          <ProfileSectionTitle icon={ShieldCheck} title="本月巡检" />
          <View style={styles.statsRow}>
            {(
              [
                ['完成', inspectionStats?.completed],
                ['提交', inspectionStats?.submitted],
                ['通过', inspectionStats?.passed],
              ] as const
            ).map(([label, value], index) => (
              <View key={label} style={[styles.stat, index > 0 && styles.statDivided]}>
                <MobileText role="number" size="xl" tone="primary">
                  {value ?? '—'}
                </MobileText>
                <MobileText size="xs" tone="muted">
                  {label}
                </MobileText>
              </View>
            ))}
          </View>
        </ProfileCard>
        <ProfileCard>
          <ProfileSectionTitle icon={UserRound} title="账号与门店" />
          <View>
            <ProfileField label="登录名" value={current.loginName} />
            <ProfileField label="角色" value="店长" />
            <ProfileField label="所属门店" value={siteName} />
          </View>
        </ProfileCard>
        <View style={styles.options}>
          <ProfileOption
            icon={ImageIcon}
            title="修改资料"
            description="更新个人头像"
            onPress={onChooseAvatar}
            disabled={locked}
            testID="profile-change-avatar"
          />
          <ProfileOption
            icon={KeyRound}
            title="修改密码"
            description="保护账号安全"
            onPress={onChangePassword}
            disabled={locked}
          />
          <ProfileOption
            icon={LogOut}
            title={busy ? '正在退出…' : '退出登录'}
            description="退出当前账号"
            onPress={onLogout}
            disabled={busy !== null}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: tokens.mobile.background, flex: 1 },
  // 帧 740:532：标题字底到头卡 ~40，头卡下提示，卡与卡间 12。
  page: {
    gap: tokens.mobileSpace.md,
    paddingBottom: tokens.mobileSpace.display,
    paddingHorizontal: tokens.mobileSpace.xl,
    paddingTop: tokens.mobileSpace.xxl,
  },
  feedback: { alignItems: 'flex-start', gap: tokens.mobileSpace.sm },
  retry: { minWidth: 120 },
  statsCard: { gap: tokens.mobileSpace.sm },
  statsRow: { alignItems: 'center', flexDirection: 'row' },
  stat: { alignItems: 'center', flex: 1, gap: 2 },
  statDivided: { borderLeftColor: tokens.mobile.border, borderLeftWidth: 1 },
  message: {
    backgroundColor: tokens.mobile.successTint,
    borderRadius: tokens.mobileRadius.control,
    padding: tokens.mobileSpace.md,
  },
  options: profileStyles.options,
});
