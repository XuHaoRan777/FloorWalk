import { type ReactNode } from 'react';
import { View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { MobileText } from './manager-ui';
import tokens from '../../mobile-tokens.json';
export function MobileEmptyState({
  title,
  description,
  icon,
  action,
  style,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.emptyState, style]}>
      {icon ? <View style={styles.emptyIcon}>{icon}</View> : null}
      <MobileText role="fixed" size="base" style={styles.emptyTitle}>
        {title}
      </MobileText>
      {description ? (
        <MobileText size="sm" tone="muted" style={styles.emptyDescription}>
          {description}
        </MobileText>
      ) : null}
      {action}
    </View>
  );
}

const styles = {
  emptyState: {
    alignItems: 'center',
    gap: tokens.mobileSpace.sm,
    justifyContent: 'center',
    padding: tokens.mobileSpace.xxl,
  },
  emptyIcon: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.primarySoft,
    borderRadius: tokens.mobileRadius.pill,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  emptyTitle: { fontWeight: '700', textAlign: 'center' },
  emptyDescription: { maxWidth: 188, textAlign: 'center' },
} satisfies Record<string, ViewStyle | TextStyle>;
