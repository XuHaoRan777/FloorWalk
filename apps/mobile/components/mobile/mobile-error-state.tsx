import { Pressable, View } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { MobileText } from './manager-ui';

// 稿「错误状态」254:12：标题 15/500 危险色、说明 13/400、重试文字链接 14/500 主色。
// 重试触控区按端约束卡 #6 撑到 44（稿文字 18 高），其余照稿。
export function MobileErrorState({
  title,
  description,
  retryLabel = '重试',
  onRetry,
  style,
}: {
  title: string;
  description?: string;
  retryLabel?: string;
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.errorState, style]}>
      <MobileText role="fixed" tone="danger" style={styles.title}>
        {title}
      </MobileText>
      {description ? (
        <MobileText tone="muted" style={styles.description}>
          {description}
        </MobileText>
      ) : null}
      {onRetry ? (
        <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retry}>
          <MobileText role="fixed" size="base" tone="primary" style={styles.retryLabel}>
            {retryLabel}
          </MobileText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = {
  errorState: { alignItems: 'flex-start', gap: 6 },
  title: { fontSize: 15, fontWeight: '500', lineHeight: 20 },
  description: { fontSize: 13, lineHeight: 17 },
  retry: { minWidth: 44, justifyContent: 'center', minHeight: 44 },
  retryLabel: { fontWeight: '500' },
} satisfies Record<string, ViewStyle | TextStyle>;
