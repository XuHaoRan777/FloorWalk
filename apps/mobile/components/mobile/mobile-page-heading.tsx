import { MobileText } from './manager-ui';
import type { MobileTextRole, MobileTextSize } from './manager-ui';
import tokens from '../../mobile-tokens.json';
import { View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';

export function MobilePageHeading({
  title,
  subtitle,
  summary,
  titleRole = 'title',
  titleSize = 'xl',
  style,
}: {
  title: string;
  subtitle?: string;
  summary?: string;
  titleRole?: MobileTextRole;
  titleSize?: MobileTextSize;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.heading, style]}>
      <View style={styles.textBlock}>
        <MobileText
          accessibilityRole="header"
          numberOfLines={2}
          role={titleRole}
          size={titleSize}
          style={styles.title}
        >
          {title}
        </MobileText>
        {subtitle ? (
          <MobileText
            numberOfLines={2}
            role="fixed"
            size="sm"
            style={styles.subtitle}
            tone="muted"
          >
            {subtitle}
          </MobileText>
        ) : null}
      </View>
      {summary ? (
        <MobileText role="fixed" size="base" style={styles.summary}>
          {summary}
        </MobileText>
      ) : null}
    </View>
  );
}

const styles = {
  heading: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: tokens.mobileSpace.md,
    minWidth: 0,
  },
  textBlock: { flex: 1, gap: tokens.mobileSpace.xs, minWidth: 0 },
  title: { fontSize: 20, lineHeight: 25 },
  subtitle: {
    fontFamily: tokens.font.sans.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  summary: {
    flexShrink: 0,
    fontFamily: tokens.font.sans.semibold,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 21,
    fontVariant: ['tabular-nums'],
  },
} satisfies Record<string, ViewStyle | TextStyle>;
