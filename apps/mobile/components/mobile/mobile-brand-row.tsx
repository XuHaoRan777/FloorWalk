import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { ViewStyle } from 'react-native';
import tokens from '../../mobile-tokens.json';
import { BrandMark } from './brand-mark';
import { MobileText } from './manager-ui';
import { formatBrandDate } from './today-format';

type Identity =
  | { role: 'manager'; siteName: string; managerName: string }
  | { role: 'admin'; organizationName: string };

// 稿「顶部品牌行」205:3：350x36、间隙 8、Logo 34、两侧文字 12px/18 muted，日期右对齐。
// 可见文字照首片帧 509:793 里的实例 509:794，不照组件主节点的占位文字。
export function MobileBrandRow({
  timestamp,
  timezone,
  trailing,
  dateLabel,
  ...identity
}: {
  timestamp: string;
  timezone: string;
  trailing?: ReactNode;
  dateLabel?: string;
} & Identity) {
  return (
    <View style={styles.brandRow} testID="mobile-brand-row">
      <BrandMark size={34} />
      {identity.role === 'manager' ? (
        <>
          {identity.siteName ? (
            <>
              <MobileText
                size="sm"
                tone="muted"
                numberOfLines={1}
                style={{ flexShrink: 1 }}
              >
                {identity.siteName}
              </MobileText>
              <MobileText size="sm" tone="muted">
                {'·'}
              </MobileText>
            </>
          ) : null}
          <MobileText size="sm" tone="muted" numberOfLines={1}>
            店长 {identity.managerName}
          </MobileText>
        </>
      ) : (
        <MobileText size="sm" tone="muted" numberOfLines={1} style={{ flexShrink: 1 }}>
          {identity.organizationName}
        </MobileText>
      )}
      <View style={styles.dateSlot}>
        <MobileText size="sm" tone="muted" numberOfLines={1}>
          {dateLabel ?? formatBrandDate(timestamp, timezone)}
        </MobileText>
      </View>
      {trailing}
    </View>
  );
}

const styles = {
  brandRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    minHeight: 36,
  },
  dateSlot: {
    alignItems: 'flex-end',
    flex: 1,
    minWidth: 0,
  },
} satisfies Record<string, ViewStyle>;
