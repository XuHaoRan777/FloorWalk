import { View } from 'react-native';
import tokens from '../../../mobile-tokens.json';
import { MobileBackRow } from '../mobile-back-row';
import { MobilePageHeading } from '../mobile-page-heading';

// FW-053 裁决 #3：二级页顶栏，左上返回行、下接标题与摘要，无品牌行（同审核详情、总部看板）。
// `label` 原是品牌行旁的上下文文字，去掉品牌行后不再显示；保留参数，调用方不用改。
export function AdminRouteHeader({
  title,
  subtitle,
  showBack,
  backLabel,
  onBack,
}: {
  label: string;
  title: string;
  subtitle?: string;
  showBack: boolean;
  backLabel: string;
  onBack: () => void;
}) {
  return (
    <View
      style={{ gap: tokens.mobileSpace.sm, paddingBottom: tokens.mobileSpace.xs }}
    >
      {showBack ? (
        <MobileBackRow
          accessibilityLabel={backLabel}
          label={backLabel}
          onPress={onBack}
          style={{ alignSelf: 'flex-start' }}
        />
      ) : null}
      <MobilePageHeading title={title} subtitle={subtitle} />
    </View>
  );
}
