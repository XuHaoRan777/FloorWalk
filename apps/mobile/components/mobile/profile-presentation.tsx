import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { MobileAvatar } from './mobile-avatar';
import { MobileText } from './manager-ui';
import tokens from '../../mobile-tokens.json';

// 「我的」两页共用资料组件，对照第六批组件（figma.md「组件清单 · 2026-11-30 新增」）：
// 资料头卡 736:376、资料分区标题 735:187、资料字段行 735:186、资料选项行 736:356。
// 尺寸按典型帧 740:532 / 740:659 量：头卡圆角 10、内边距 16、头像 48；信息卡圆角 20、内边距 16；
// 字段行间距 40；选项行高 56、图标盒 40 浅灰底、行间 8。字号按字宽量（品牌行 12px 字宽为准）：
// 昵称/分区标题 14，字段/角色胶囊/选项标题 12，提示与选项说明 11。
export function ProfileHero({
  avatarUrl,
  avatarFailed,
  avatarUploading = false,
  displayName,
  role,
  context,
  hint,
  hintTone = 'muted',
  onAvatarError,
}: {
  avatarUrl: string | null;
  avatarFailed: boolean;
  avatarUploading?: boolean;
  displayName: string;
  role: string;
  context: string;
  hint: string;
  hintTone?: 'muted' | 'danger';
  onAvatarError: () => void;
}) {
  return (
    <View style={styles.heroBlock}>
      <View style={styles.hero}>
        <MobileAvatar
          failed={avatarFailed}
          name={displayName}
          onError={onAvatarError}
          testID="profile-avatar"
          uploading={avatarUploading}
          uri={avatarUrl}
        />
        <View style={styles.identity}>
          <MobileText
            accessibilityLabel="当前昵称"
            role="fixed"
            size="base"
            numberOfLines={1}
            style={styles.displayName}
          >
            {displayName}
          </MobileText>
          <View style={styles.identityDetails}>
            <View style={styles.rolePill}>
              <MobileText role="fixed" size="sm" style={styles.roleText}>
                {role}
              </MobileText>
            </View>
            <MobileText size="sm" tone="muted" numberOfLines={1} style={styles.context}>
              {context}
            </MobileText>
          </View>
        </View>
      </View>
      {/* 头像加载失败 763:870 / 764:1658：提示改错误色（step4「盲评回修」），文字不变。 */}
      <MobileText size="xs" tone={hintTone} style={styles.hint}>
        {hint}
      </MobileText>
    </View>
  );
}

export function ProfileCard({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function ProfileSectionTitle({
  icon: Icon,
  title,
}: {
  icon: LucideIcon;
  title: string;
}) {
  return (
    <View style={styles.sectionTitle}>
      <View style={styles.sectionIcon}>
        <Icon color={tokens.mobile.primary} size={19} strokeWidth={1.9} />
      </View>
      <MobileText role="fixed" size="base">
        {title}
      </MobileText>
    </View>
  );
}

export function ProfileField({
  label,
  value,
  accessibilityLabel,
  testID,
}: {
  label: string;
  value: string;
  accessibilityLabel?: string;
  testID?: string;
}) {
  return (
    <View style={styles.field}>
      <MobileText role="fixed" size="sm" tone="muted">
        {label}
      </MobileText>
      <MobileText
        accessibilityLabel={
          accessibilityLabel ??
          (label === '登录名' ? '当前登录名' : label === '角色' ? '当前角色' : label)
        }
        numberOfLines={label === '登录名' ? 1 : 2}
        ellipsizeMode={label === '登录名' ? 'middle' : 'tail'}
        role="fixed"
        size="sm"
        style={styles.fieldValue}
        testID={testID}
      >
        {value}
      </MobileText>
    </View>
  );
}

export function ProfileOption({
  icon: Icon,
  title,
  description,
  onPress,
  disabled = false,
  testID,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}) {
  // 禁用 736:355（帧 765:2252）：图标与文字转禁用色，底不变。
  const iconColor = disabled ? tokens.mobile.disabled : tokens.mobile.primary;
  return (
    <Pressable
      accessibilityLabel={title}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.option, pressed && !disabled && styles.optionPressed]}
      testID={testID}
    >
      <View style={styles.optionIcon}>
        <Icon color={iconColor} size={20} strokeWidth={1.9} />
      </View>
      <View style={styles.optionCopy}>
        <MobileText
          role="fixed"
          size="sm"
          tone={disabled ? 'disabled' : 'foreground'}
          style={styles.optionTitle}
        >
          {title}
        </MobileText>
        <MobileText size="xs" tone={disabled ? 'disabled' : 'muted'} numberOfLines={1}>
          {description}
        </MobileText>
      </View>
      <ChevronRight
        color={disabled ? tokens.mobile.disabled : tokens.mobile.foreground}
        size={18}
        strokeWidth={1.9}
      />
    </Pressable>
  );
}

const styles = {
  heroBlock: { gap: tokens.mobileSpace.sm },
  hero: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    flexDirection: 'row',
    gap: tokens.mobileSpace.lg,
    padding: tokens.mobileSpace.lg,
  },
  hint: { textAlign: 'center' },
  identity: { flex: 1, gap: tokens.mobileSpace.xs, minWidth: 0 },
  displayName: { maxWidth: '100%' },
  identityDetails: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    minWidth: 0,
  },
  rolePill: {
    backgroundColor: tokens.mobile.primarySoft,
    borderRadius: tokens.mobileRadius.pill,
    paddingHorizontal: tokens.mobileSpace.lg,
    paddingVertical: 2,
  },
  roleText: { color: tokens.mobile.primaryText },
  context: { flexShrink: 1 },
  card: {
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.card,
    borderWidth: 1,
    gap: tokens.mobileSpace.md,
    padding: tokens.mobileSpace.lg,
  },
  sectionTitle: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
  },
  sectionIcon: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.primarySoft,
    borderRadius: tokens.mobileRadius.control,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  field: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.mobileSpace.md,
    justifyContent: 'space-between',
    minHeight: 40,
  },
  fieldValue: {
    color: tokens.mobile.foreground,
    flex: 1,
    minWidth: 0,
    textAlign: 'right',
  },
  options: { gap: tokens.mobileSpace.sm },
  option: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    flexDirection: 'row',
    gap: tokens.mobileSpace.lg,
    minHeight: 58,
    paddingHorizontal: tokens.mobileSpace.lg,
    paddingVertical: tokens.mobileSpace.sm,
  },
  // 按下 736:345：浅主色底。
  optionPressed: { backgroundColor: tokens.mobile.pressedBackground },
  optionIcon: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.disabledBackground,
    borderRadius: tokens.mobileRadius.control,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  optionCopy: { flex: 1, gap: 2, minWidth: 0 },
  optionTitle: { fontFamily: tokens.font.sans.medium, fontWeight: '500' },
} satisfies Record<string, ViewStyle | TextStyle>;

export const profileStyles = styles;
