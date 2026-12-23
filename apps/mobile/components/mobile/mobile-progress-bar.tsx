import { View } from 'react-native';
import type { ViewStyle } from 'react-native';
import tokens from '../../mobile-tokens.json';

// 稿「进度条 / 混合七项」173:4：350x8、圆角 999、裁剪、底色 color/group，
// 七段等宽紧挨（间隙 0），段本身不倒角，圆角只在外层两端。
export function MobileProgressBar({ colors }: { colors: string[] }) {
  return (
    <View accessibilityElementsHidden style={styles.track}>
      {colors.map((color, index) => (
        <View
          key={`${color}-${index}`}
          style={[styles.segment, { backgroundColor: color }]}
        />
      ))}
    </View>
  );
}

const styles = {
  track: {
    backgroundColor: tokens.mobile.disabledBackground,
    borderRadius: tokens.mobileRadius.pill,
    flexDirection: 'row',
    height: 8,
    overflow: 'hidden',
  },
  segment: {
    flex: 1,
    minWidth: 0,
  },
} satisfies Record<string, ViewStyle>;
