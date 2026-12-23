import { RefreshCw } from 'lucide-react-native';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { MobileText } from '../manager-ui';
import tokens from '../../../mobile-tokens.json';

// 改判记录：FW-053 plan 组件表 #4（首次判定、后续改判、无历史）。
// 无历史不渲染；有历史时为顶分隔线下的一行「首次结论 → 当前结论」，
// 完成后人工改判再加一行改判色（`mobile.change*`）标记，图标与文字同色，不单靠颜色表达。
export function ReviewChangeRecord({
  firstResult,
  currentResult,
  manuallyDecidedAfterCompletion,
}: {
  firstResult: string | null;
  currentResult: string;
  manuallyDecidedAfterCompletion: boolean;
}) {
  if (firstResult === null) return null;
  return (
    <View style={styles.record}>
      <MobileText size="xs" tone="muted">
        {'首次结论：' + firstResult + '　→　当前结论：' + currentResult}
      </MobileText>
      {manuallyDecidedAfterCompletion ? (
        <View style={styles.changed}>
          <RefreshCw
            color={tokens.mobile.changeText}
            size={12}
            strokeWidth={2}
          />
          <MobileText
            role="fixed"
            size="xs"
            style={textStyles.changed}
            tone="change"
          >
            完成后人工改判
          </MobileText>
        </View>
      ) : null}
    </View>
  );
}

const styles = {
  record: {
    borderTopColor: tokens.mobile.border,
    borderTopWidth: 1,
    gap: tokens.mobileSpace.xs,
    paddingTop: tokens.mobileSpace.sm,
  },
  changed: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: tokens.mobile.changeTint,
    borderRadius: 6,
    flexDirection: 'row',
    gap: tokens.mobileSpace.xs,
    paddingHorizontal: tokens.mobileSpace.sm,
    paddingVertical: 2,
  },
} satisfies Record<string, ViewStyle>;

const textStyles = {
  changed: { fontWeight: '600' },
} satisfies Record<string, TextStyle>;
