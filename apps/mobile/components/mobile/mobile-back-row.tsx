import { useState } from 'react';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';
import tokens from '../../mobile-tokens.json';
import { MobileText } from './manager-ui';

type BackPreviewState = 'default' | 'pressed' | 'focused';

export function MobileBackRow({
  label,
  accessibilityLabel,
  onPress,
  previewState = 'default',
  onFocus,
  onBlur,
  style,
}: {
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  previewState?: BackPreviewState;
  onFocus?: PressableProps['onFocus'];
  onBlur?: PressableProps['onBlur'];
  style?: StyleProp<ViewStyle>;
}) {
  const [focused, setFocused] = useState(false);
  const showFocus = previewState === 'focused' || (focused && previewState === 'default');

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.backRow,
        (pressed || previewState === 'pressed') && styles.pressed,
        style,
      ]}
    >
      {({ pressed }) => {
        const showRing = showFocus && !pressed;
        return (
          <>
            <ChevronLeft
              color={tokens.mobile.mutedForeground}
              size={18}
              strokeWidth={1.75}
            />
            <MobileText role="fixed" size="sm" tone="muted">
              {label}
            </MobileText>
            {showRing ? (
              <View pointerEvents="none" style={styles.focusRing} />
            ) : null}
          </>
        );
      }}
    </Pressable>
  );
}

const styles = {
  backRow: {
    alignItems: 'center',
    borderRadius: tokens.mobileRadius.control,
    flexDirection: 'row',
    gap: tokens.mobileSpace.xs,
    justifyContent: 'flex-start',
    minHeight: 44,
    minWidth: 44,
    position: 'relative',
  },
  pressed: { backgroundColor: tokens.mobile.primarySoft },
  focusRing: {
    borderColor: tokens.mobile.primary,
    borderRadius: tokens.mobileRadius.control,
    borderWidth: 2,
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
} satisfies Record<string, ViewStyle>;
