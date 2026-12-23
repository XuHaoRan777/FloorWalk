import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import tokens from '../../mobile-tokens.json';
import { classes, styles } from './styles';
import { useTabColors } from './use-tab-colors';

export function PrimaryButton({
  children,
  onPress,
  disabled = false,
  variant = 'primary',
  testID,
  pressFeedback = 'surface',
  focusRing = false,
  loading = false,
  previewPressed = false,
  style,
  accessibilityHint,
}: {
  children: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
  testID?: string;
  pressFeedback?: 'scale' | 'surface';
  focusRing?: boolean;
  loading?: boolean;
  previewPressed?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
}) {
  const reduceMotion = useReducedMotion();
  const [focused, setFocused] = useState(false);
  const colors = useTabColors();
  const overlayOpacity = useSharedValue(previewPressed ? 1 : 0);
  const [isPressed, setIsPressed] = useState(false);
  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.get(),
  }));
  const mobileSurface = pressFeedback === 'surface';
  const unavailable = disabled && !loading;
  const inactive = disabled || loading;
  const backgroundColor = unavailable
    ? colors.mobileDisabledBackground
    : variant === 'secondary'
      ? colors.mobileSurface
      : variant === 'danger'
        ? colors.mobileDanger
        : colors.mobilePrimary;
  const textColor = unavailable
    ? colors.mobileDisabledForeground
    : variant === 'secondary'
      ? isPressed || previewPressed
        ? colors.mobileSurface
        : colors.mobileForeground
      : colors.mobileSurface;

  function setPressed(pressed: boolean) {
    const target = pressed ? 1 : 0;
    overlayOpacity.set(
      reduceMotion
        ? target
        : withTiming(target, {
            duration: 120,
            easing: Easing.bezier(0.2, 0, 0, 1),
            reduceMotion: ReduceMotion.System,
          }),
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      className={`${
        unavailable || variant === 'secondary'
          ? classes.secondaryButton
          : variant === 'danger'
            ? classes.dangerButton
            : classes.primaryButton
      } ${!mobileSurface && !inactive && !reduceMotion ? classes.pressMotion : ''}`}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onPressIn={() => {
        setIsPressed(true);
        if (mobileSurface) setPressed(true);
      }}
      onPressOut={() => {
        setIsPressed(false);
        if (mobileSurface) setPressed(false);
      }}
      pressRetentionOffset={{ top: 8, right: 8, bottom: 8, left: 8 }}
      testID={testID}
      style={[
        styles.button,
        {
          borderRadius: tokens.mobileRadius.control,
          height: 44,
          minHeight: 44,
          minWidth: 152,
          paddingHorizontal: tokens.mobileSpace.lg,
        },
        style,
        mobileSurface && {
          backgroundColor,
          borderColor: colors.mobileBorder,
          borderWidth: !unavailable && variant === 'secondary' ? 1 : 0,
          overflow: 'hidden',
        },
      ]}
    >
      {mobileSurface && !inactive ? (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor:
                variant === 'secondary'
                  ? colors.mobilePrimary
                  : variant === 'danger'
                    ? tokens.mobile.danger
                    : colors.mobilePrimaryText,
            },
            overlayStyle,
          ]}
        />
      ) : null}
      {(mobileSurface || focusRing) && focused && !inactive ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 2,
            right: 2,
            bottom: 2,
            left: 2,
            borderWidth: 2,
            borderRadius: tokens.mobileRadius.control - 2,
            borderColor:
              variant === 'secondary' ? colors.primary : colors.mobileSurface,
          }}
        />
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        {loading ? <ActivityIndicator size={16} color={textColor} /> : null}
        <Text
          className={
            unavailable
              ? classes.muted
              : variant === 'secondary'
                ? classes.secondaryButtonText
                : classes.primaryButtonText
          }
          style={[
            styles.buttonText,
            {
              color: textColor,
              fontFamily:
                variant === 'primary'
                  ? tokens.mobileFont.display.medium
                  : tokens.font.sans.medium,
              fontSize: 14,
              fontWeight: '500',
              lineHeight: 21,
            },
          ]}
        >
          {children}
        </Text>
      </View>
    </Pressable>
  );
}
