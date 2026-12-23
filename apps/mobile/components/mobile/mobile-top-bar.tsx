import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import tokens from '../../mobile-tokens.json';
import type { MobileTextRole, MobileTextSize } from './manager-ui';
import { MobileBackRow } from './mobile-back-row';
import { MobilePageHeading } from './mobile-page-heading';

export function MobileTopBar({
  title,
  subtitle,
  leading,
  trailing,
  onBack,
  titleRole = 'title',
  titleSize = 'xl',
  backLabel = '返回上级页面',
  backText = '返回',
  style,
}: {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onBack?: () => void;
  titleRole?: MobileTextRole;
  titleSize?: MobileTextSize;
  backLabel?: string;
  backText?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.topBar, style]}>
      {onBack ? (
        <MobileBackRow
          accessibilityLabel={backLabel}
          label={backText}
          onPress={onBack}
        />
      ) : null}
      {leading}
      <MobilePageHeading
        title={title}
        subtitle={subtitle}
        titleRole={titleRole}
        titleSize={titleSize}
        style={styles.topBarHeading}
      />
      {trailing}
    </View>
  );
}

const styles = {
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    minHeight: 56,
    paddingHorizontal: tokens.mobileSpace.lg,
    paddingVertical: tokens.mobileSpace.sm,
  },
  topBarHeading: {
    flex: 1,
    gap: tokens.mobileSpace.xs,
    minWidth: 0,
  },
} satisfies Record<string, ViewStyle>;
