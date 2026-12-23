import { ActivityIndicator, Image, View } from 'react-native';
import type { ImageStyle, ViewStyle } from 'react-native';
import { MobileText } from './manager-ui';
import tokens from '../../mobile-tokens.json';

// 稿「头像」249:30（总览 249:379）：文字头像＝主色浅底圆＋首字主色文楷，图片头像＝圆形裁切；
// 两种尺寸 32 / 48（资料头卡 736:376 用 48）。上传中在原头像上叠半透明白层＋主色进度环，
// 头像图片读不出时退回文字头像（帧 763:870），说明文字由页面给出。
export function MobileAvatar({
  name,
  uri,
  size = 'lg',
  failed = false,
  uploading = false,
  onError,
  testID,
}: {
  name: string;
  uri: string | null;
  size?: 'sm' | 'lg';
  failed?: boolean;
  uploading?: boolean;
  onError?: () => void;
  testID?: string;
}) {
  const box = size === 'lg' ? 48 : 32;
  const round = { borderRadius: tokens.mobileRadius.pill, height: box, width: box };
  return (
    <View style={[styles.frame, round]}>
      {uri && !failed ? (
        <Image
          accessibilityLabel="当前头像"
          onError={onError}
          resizeMode="cover"
          source={{ uri }}
          style={round as ImageStyle}
          testID={testID}
        />
      ) : (
        <View
          accessibilityLabel={failed ? '头像加载失败' : '尚未设置头像'}
          style={[styles.placeholder, round]}
        >
          <MobileText role="title" size={size === 'lg' ? 'xl' : 'base'} tone="primary">
            {name.slice(0, 1)}
          </MobileText>
        </View>
      )}
      {uploading ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.uploading, round]}
        >
          <ActivityIndicator color={tokens.mobile.primary} size="small" />
        </View>
      ) : null}
    </View>
  );
}

const styles = {
  frame: { overflow: 'hidden', position: 'relative' },
  placeholder: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.primarySoft,
    justifyContent: 'center',
  },
  uploading: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    top: 0,
  },
} satisfies Record<string, ViewStyle>;
