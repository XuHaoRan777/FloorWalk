import { ImageOff, Trash2 } from 'lucide-react-native';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import type {
  ImageSourcePropType,
  StyleProp,
  TextStyle,
  ViewStyle,
} from 'react-native';
import type { ReactNode } from 'react';
import { MobileButton, MobileText } from './manager-ui';
import { MobileStatusTag } from './mobile-status-tag';

import tokens from '../../mobile-tokens.json';

export type MobilePhotoState =
  | 'taken'
  | 'empty'
  | 'uploading'
  | 'failed'
  | 'image-failed';

// 照片卡：b.css `.photo-slot`、组件稿 components.html「拍照位置」与当前任务帧 697:2 / 707:1167。
// 宽高比 1.45、最小高 118、圆角 16；空位虚线主色描边浅蓝底，已拍铺满照片＋白底说明条，
// 上传中主色描边，上传失败与照片加载失败危险色描边。
export function MobilePhotoSlot({
  state,
  source,
  label,
  accessibilityLabel,
  count,
  icon,
  disabled = false,
  onPress,
  onRetry,
  onRemove,
  removeLabel,
  removeDisabled = false,
  style,
  testID,
}: {
  state: MobilePhotoState;
  source?: ImageSourcePropType;
  label?: string;
  accessibilityLabel?: string;
  count?: string;
  icon?: ReactNode;
  disabled?: boolean;
  onPress?: () => void;
  onRetry?: () => void;
  onRemove?: () => void;
  removeLabel?: string;
  removeDisabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const content =
    state === 'taken' ? (
      <View style={styles.photoSlot}>
        {source ? (
          <Image
            accessibilityLabel={accessibilityLabel ?? label}
            resizeMode="cover"
            source={source}
            style={styles.photoImage}
          />
        ) : null}
        <View style={styles.photoCaption}>
          <MobileText role="fixed" size="xs" style={textStyles.captionText}>
            {count ?? label ?? '已拍摄'}
          </MobileText>
        </View>
        {onRemove ? (
          <Pressable
            accessibilityLabel={removeLabel}
            accessibilityRole="button"
            disabled={removeDisabled}
            onPress={onRemove}
            style={({ pressed }) => [
              styles.removeButton,
              pressed && { backgroundColor: tokens.mobile.pressedBackground },
            ]}
          >
            <Trash2 color={tokens.mobile.foreground} size={18} />
          </Pressable>
        ) : null}
      </View>
    ) : state === 'empty' ? (
      <Pressable
        accessibilityLabel={accessibilityLabel ?? label ?? '拍摄照片'}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        testID={testID}
        style={({ pressed }) => [
          styles.photoSlot,
          styles.photoEmpty,
          pressed && { backgroundColor: tokens.mobile.primaryTint },
        ]}
      >
        <View style={styles.photoEmptyContent}>
          {icon}
          <MobileText
            role="fixed"
            size="sm"
            tone="primary"
            style={textStyles.emphasisText}
          >
            {label ?? '拍摄照片'}
          </MobileText>
        </View>
      </Pressable>
    ) : state === 'uploading' ? (
      <View
        accessibilityLiveRegion="polite"
        accessibilityRole="progressbar"
        style={[styles.photoSlot, styles.photoUploading]}
      >
        <ActivityIndicator color={tokens.mobile.primary} size="small" />
        <MobileText
          role="fixed"
          size="xs"
          tone="primary"
          style={textStyles.emphasisText}
        >
          {label ?? '正在上传照片'}
        </MobileText>
      </View>
    ) : state === 'failed' ? (
      <View style={[styles.photoSlot, styles.photoFailed]}>
        <MobileStatusTag status="failed" label={label ?? '上传失败'} />
        {onRetry ? (
          <MobileButton
            onPress={onRetry}
            style={styles.retryButton}
            variant="secondary"
          >
            重新上传
          </MobileButton>
        ) : null}
      </View>
    ) : (
      <View style={[styles.photoSlot, styles.photoFailed]}>
        <ImageOff color={tokens.mobile.dangerText} size={22} />
        <MobileText
          role="fixed"
          size="xs"
          tone="danger"
          style={textStyles.emphasisText}
        >
          {label ?? '照片加载失败'}
        </MobileText>
        {onRetry ? (
          <MobileButton
            onPress={onRetry}
            style={styles.retryButton}
            variant="secondary"
          >
            重新加载
          </MobileButton>
        ) : null}
      </View>
    );

  return <View style={style}>{content}</View>;
}

const styles = {
  photoSlot: {
    alignItems: 'center',
    aspectRatio: 1.45,
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.photo,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 118,
    overflow: 'hidden',
    position: 'relative',
    width: '100%',
  },
  photoImage: { height: '100%', width: '100%' },
  photoCaption: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.surface,
    borderRadius: tokens.mobileRadius.control,
    bottom: tokens.mobileSpace.sm,
    flexDirection: 'row',
    left: tokens.mobileSpace.sm,
    minHeight: 32,
    paddingHorizontal: tokens.mobileSpace.sm,
    position: 'absolute',
    right: tokens.mobileSpace.sm,
  },
  removeButton: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.surface,
    borderRadius: tokens.mobileRadius.pill,
    height: 44,
    justifyContent: 'center',
    position: 'absolute',
    right: tokens.mobileSpace.xs,
    top: tokens.mobileSpace.xs,
    width: 44,
  },
  photoEmpty: {
    backgroundColor: tokens.mobile.primarySoft,
    borderColor: tokens.mobile.primary,
    borderStyle: 'dashed',
  },
  photoEmptyContent: {
    alignItems: 'center',
    gap: tokens.mobileSpace.sm,
  },
  photoUploading: {
    borderColor: tokens.mobile.primary,
    flexDirection: 'row',
    gap: tokens.mobileSpace.sm,
    padding: tokens.mobileSpace.lg,
  },
  photoFailed: {
    borderColor: tokens.mobile.danger,
    gap: tokens.mobileSpace.sm,
    padding: tokens.mobileSpace.md,
  },
  retryButton: { minWidth: 0 },
} satisfies Record<string, ViewStyle>;

const textStyles = {
  captionText: {
    color: tokens.mobile.foreground,
    fontFamily: tokens.font.sans.semibold,
    fontWeight: '600',
  },
  emphasisText: {
    fontFamily: tokens.font.sans.semibold,
    fontWeight: '600',
  },
} satisfies Record<string, TextStyle>;
