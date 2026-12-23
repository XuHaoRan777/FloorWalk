import { BottomTabBar, type BottomTabBarProps } from 'expo-router/tabs';
import type { ViewStyle } from 'react-native';
import tokens from '../../mobile-tokens.json';

export function MobileBottomBar(props: BottomTabBarProps) {
  return (
    <BottomTabBar
      {...props}
      style={[
        styles.bottomBar,
        {
          height: 61 + props.insets.bottom,
          paddingBottom: props.insets.bottom,
        },
      ]}
    />
  );
}

const styles = {
  // 稿「底栏」组件集 211:4：390x61，白底，顶部 1px #f0f0f0。
  bottomBar: {
    backgroundColor: tokens.mobile.surface,
    borderTopColor: tokens.mobile.border,
    borderTopWidth: 1,
  },
} satisfies Record<string, ViewStyle>;
