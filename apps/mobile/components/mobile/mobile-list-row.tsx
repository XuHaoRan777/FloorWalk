import { type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { MobileText } from './manager-ui';
import tokens from '../../mobile-tokens.json';
export function MobileListRow({
  title,
  description,
  trailing,
  titleRole = 'body',
  variant = 'list',
  leading,
  onPress,
  style,
  testID,
}: {
  title: string;
  description?: string;
  trailing?: ReactNode;
  titleRole?: 'body' | 'fixed';
  variant?: 'list' | 'entry';
  leading?: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const content = (
    <>
      {leading ? <View style={styles.entryLeading}>{leading}</View> : null}
      <View style={[styles.listRowText, variant === 'entry' && styles.entryText]}>
        <MobileText
          role={variant === 'entry' ? 'fixed' : titleRole}
          size={variant === 'entry' ? 'sm' : 'base'}
          numberOfLines={2}
          style={variant === 'entry' ? styles.entryTitle : undefined}
        >
          {title}
        </MobileText>
        {description ? (
          <MobileText
            size={variant === 'entry' ? 'xs' : 'sm'}
            tone="muted"
            numberOfLines={2}
          >
            {description}
          </MobileText>
        ) : null}
      </View>
      {trailing}
    </>
  );

  return onPress ? (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        variant === 'entry' ? styles.entryRow : styles.listRow,
        style,
        pressed && { backgroundColor: tokens.mobile.primarySoft },
      ]}
    >
      {content}
    </Pressable>
  ) : (
    <View style={[variant === 'entry' ? styles.entryRow : styles.listRow, style]} testID={testID}>{content}</View>
  );
}

const styles = {
  listRow: {
    alignItems: 'center',
    borderBottomColor: tokens.mobile.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: tokens.mobileSpace.md,
    minHeight: 56,
    paddingVertical: tokens.mobileSpace.sm,
  },
  listRowText: { flex: 1, gap: tokens.mobileSpace.xs, minWidth: 0 },
  // 稿「入口行」246:2：350x60、白底圆角 10、内边距 8/12、间隙 12、leading 36 底片。
  entryRow: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 1,
    flexDirection: 'row',
    gap: tokens.mobileSpace.md,
    minHeight: 60,
    paddingHorizontal: tokens.mobileSpace.md,
    paddingVertical: tokens.mobileSpace.sm,
  },
  entryLeading: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.primarySoft,
    borderRadius: tokens.mobileRadius.control,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  entryTitle: { fontWeight: '700', lineHeight: 18 },
  entryText: { gap: 2 },
} satisfies Record<string, ViewStyle | TextStyle>;
