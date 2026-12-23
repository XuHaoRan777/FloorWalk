import {
  avatarMimeTypes,
  maxAvatarSizeBytes,
  updateMeRequestSchema,
  type CurrentUser,
} from '@libs/shared';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Image as ImageIcon,
  KeyRound,
  LogOut,
  Pencil,
  ShieldCheck,
} from 'lucide-react-native';
import {
  api,
  ApiError,
  AvatarInputError,
  userFacingError,
} from '../../lib/api';
import { AdminField } from './admin/admin-ui';
import { ManagerProfileScreen } from './manager-profile-screen';
import { ErrorBanner } from './error-banner';
import { AdminProfileHeader } from './profile-header';
import { MobileButton, MobileText } from './manager-ui';
import {
  ProfileCard,
  ProfileField,
  ProfileHero,
  ProfileOption,
  ProfileSectionTitle,
  profileStyles,
} from './profile-presentation';
import { inspectorRecords } from '../../lib/api/records';
import type { Session } from './session';
import tokens from '../../mobile-tokens.json';

export function ProfileScreen({
  session,
  onProfileChange,
  onExpired,
  onLogout,
  logoutError,
}: {
  session: Session;
  onProfileChange: (session: Session) => void;
  onExpired: () => void;
  onLogout: () => void;
  logoutError?: string | null;
}) {
  const router = useRouter();
  const [profile, setProfile] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const loadVersion = useRef(0);
  const [busy, setBusy] = useState<'avatar' | 'nickname' | null>(null);
  const busyRef = useRef(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  // 只在真正上传时叠「上传中」层（头像 249:30 上传态），选图期间不叠。
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [inspectionStats, setInspectionStats] = useState<{
    completed: number;
    submitted: number;
    passed: number;
  } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const current = profile ?? session.user;
  const locked = loading || busy !== null;

  const reportError = useCallback(
    (cause: unknown) => {
      if (cause instanceof ApiError && cause.status === 401) {
        onExpired();
        return;
      }
      setError(
        cause instanceof AvatarInputError
          ? cause.message
          : userFacingError(cause),
      );
    },
    [onExpired],
  );

  const applyProfile = useCallback(
    (user: CurrentUser) => {
      setProfile(user);
      setAvatarFailed(false);
      onProfileChange({ user });
    },
    [onProfileChange],
  );

  const refreshProfile = useCallback(async () => {
    const version = ++loadVersion.current;
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const user = await api.me();
      if (version === loadVersion.current) applyProfile(user);
      if (user.role === 'store_manager') {
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        const from = `${monthStart.getFullYear()}-${String(monthStart.getMonth() + 1).padStart(2, '0')}-01`;
        const to = `${monthEnd.getFullYear()}-${String(monthEnd.getMonth() + 1).padStart(2, '0')}-${String(monthEnd.getDate()).padStart(2, '0')}`;
        let cursor: string | undefined;
        let completed = 0;
        let submitted = 0;
        let passed = 0;
        do {
          const page = await inspectorRecords(cursor, 50);
          const monthly = page.items.filter((item) => {
            const date = item.taskDate ?? item.createdAt.slice(0, 10);
            return date >= from && date <= to;
          });
          completed += monthly.length;
          submitted += monthly.filter((item) => item.submittedAt !== null).length;
          passed += monthly.filter((item) => item.status === 'passed').length;
          if (
            page.items.length > 0 &&
            page.items.every(
              (item) => (item.taskDate ?? item.createdAt.slice(0, 10)) < from,
            )
          )
            break;
          cursor = page.nextCursor ?? undefined;
        } while (cursor);
        if (version === loadVersion.current)
          setInspectionStats({ completed, submitted, passed });
      }
    } catch (cause) {
      if (version === loadVersion.current) reportError(cause);
    } finally {
      if (version === loadVersion.current) setLoading(false);
    }
  }, [applyProfile, reportError]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshProfile();
    } finally {
      setRefreshing(false);
    }
  }, [refreshProfile]);

  useFocusEffect(
    useCallback(() => {
      void refreshProfile();
      return () => {
        loadVersion.current += 1;
      };
    }, [refreshProfile]),
  );

  if (current.role === 'store_manager') {
    return (
      <ManagerProfileScreen
        profile={profile}
        inspectionStats={inspectionStats}
        current={current}
        loading={loading}
        locked={locked}
        busy={busy}
        error={error ?? logoutError ?? null}
        message={message}
        avatarFailed={avatarFailed}
        avatarUploading={avatarUploading}
        onAvatarError={() => setAvatarFailed(true)}
        refreshing={refreshing}
        onRefresh={() => void refresh()}
        onChooseAvatar={() => void chooseAvatar()}
        onChangePassword={() => router.push('/change-password')}
        onLogout={onLogout}
      />
    );
  }

  async function saveName() {
    if (busyRef.current || loading) return;
    const input = updateMeRequestSchema.safeParse({ displayName: draftName });
    if (!input.success) {
      setError('昵称需为 1～30 字。');
      return;
    }
    busyRef.current = true;
    setBusy('nickname');
    setError(null);
    setMessage(null);
    try {
      await api.updateMe(input.data);
      applyProfile(await api.me());
      setEditingName(false);
      setMessage('昵称已保存。');
    } catch (cause) {
      reportError(cause);
    } finally {
      busyRef.current = false;
      setBusy(null);
    }
  }

  async function chooseAvatar() {
    if (busyRef.current || loading) return;
    busyRef.current = true;
    setBusy('avatar');
    setError(null);
    setMessage(null);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 1,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      if (
        asset.mimeType &&
        !avatarMimeTypes.some((supported) => supported === asset.mimeType)
      ) {
        throw new AvatarInputError('仅支持 JPEG 或 PNG 头像。');
      }
      if (asset.fileSize !== undefined && asset.fileSize > maxAvatarSizeBytes) {
        throw new AvatarInputError('头像不能超过 2MB。');
      }
      setAvatarUploading(true);
      await api.uploadAvatar(
        asset.uri,
        asset.fileName ??
          (asset.mimeType === 'image/png' ? 'avatar.png' : 'avatar.jpg'),
      );
      applyProfile(await api.me());
      setMessage('头像已更新。');
    } catch (cause) {
      reportError(cause);
    } finally {
      busyRef.current = false;
      setAvatarUploading(false);
      setBusy(null);
    }
  }

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <AdminProfileHeader organizationName={current.org.name} />
      <ScrollView
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            colors={[tokens.mobile.primary]}
            refreshing={refreshing}
            onRefresh={() => void refresh()}
          />
        }
      >
        {error || logoutError ? (
          <View style={styles.feedback}>
            <ErrorBanner message={error ?? logoutError ?? null} />
            {error ? (
              <MobileButton
                disabled={busy !== null}
                onPress={() => void refresh()}
                style={styles.retry}
                variant="secondary"
              >
                重试
              </MobileButton>
            ) : null}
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
          role="管理员"
          context={current.org.name}
          hint={avatarFailed ? '头像加载失败' : '点击下方选项更换头像'}
          hintTone={avatarFailed ? 'danger' : 'muted'}
          onAvatarError={() => setAvatarFailed(true)}
        />
        <ProfileCard>
          <ProfileSectionTitle icon={ShieldCheck} title="账号资料" />
          <View>
            {editingName ? (
              // 帧 765:2252：编辑时昵称行换成「昵称」标签＋输入框，保存/取消在卡片下方。
              <View style={styles.nameEditor}>
                <AdminField
                  label="昵称"
                  value={draftName}
                  onChangeText={setDraftName}
                  disabled={locked}
                  maxLength={30}
                  visual="route"
                />
              </View>
            ) : (
              <ProfileField
                accessibilityLabel="当前昵称"
                label="昵称"
                value={current.displayName}
              />
            )}
            <ProfileField label="登录名" value={current.loginName} />
            <ProfileField label="角色" value="管理员" />
            <ProfileField label="所属商家" value={current.org.name} />
          </View>
        </ProfileCard>
        {editingName ? (
          <View style={styles.editActions}>
            <MobileButton
              disabled={locked}
              loading={busy === 'nickname'}
              onPress={() => void saveName()}
              style={styles.editAction}
            >
              {busy === 'nickname' ? '保存中…' : '保存昵称'}
            </MobileButton>
            <MobileButton
              disabled={locked}
              onPress={() => setEditingName(false)}
              style={styles.editAction}
              variant="secondary"
            >
              取消编辑
            </MobileButton>
          </View>
        ) : null}
        <View style={styles.options}>
          <ProfileOption
            icon={Pencil}
            title="修改资料"
            description="编辑管理员昵称"
            onPress={() => {
              setDraftName(current.displayName);
              setEditingName(true);
            }}
            disabled={locked}
            testID="profile-edit"
          />
          <ProfileOption
            icon={ImageIcon}
            title="修改头像"
            description="更换个人头像"
            onPress={() => void chooseAvatar()}
            disabled={locked}
            testID="profile-change-avatar"
          />
          <ProfileOption
            icon={KeyRound}
            title="修改密码"
            description="保护账号安全"
            onPress={() => router.push('/change-password')}
            disabled={locked}
          />
          <ProfileOption
            icon={LogOut}
            title="退出登录"
            description="退出当前账号"
            onPress={onLogout}
            disabled={busy !== null}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = {
  screen: { backgroundColor: tokens.mobile.background, flex: 1 },
  // 帧 740:659：与店长页同一套间距（卡与卡间 12）。
  page: {
    gap: tokens.mobileSpace.md,
    paddingBottom: tokens.mobileSpace.display,
    paddingHorizontal: tokens.mobileSpace.xl,
    paddingTop: tokens.mobileSpace.xxl,
  },
  feedback: { alignItems: 'flex-start' as const, gap: tokens.mobileSpace.sm },
  retry: { minWidth: 120 },
  message: {
    backgroundColor: tokens.mobile.successTint,
    borderRadius: tokens.mobileRadius.control,
    padding: tokens.mobileSpace.md,
  },
  nameEditor: { paddingBottom: tokens.mobileSpace.sm },
  editActions: { flexDirection: 'row' as const, gap: tokens.mobileSpace.sm },
  editAction: { flex: 1, minWidth: 0 },
  options: profileStyles.options,
};
