import { useCallback, useState } from 'react';
import { Image, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import type { SignedEvidenceResponse } from '@libs/shared';
import { ImageOff } from 'lucide-react-native';
import { evidenceUrl } from '../../../lib/api/records';
import { MobileButton, MobileText } from '../manager-ui';
import { MobilePhotoSlot } from '../manager-task-ui';
import { useAdminResource } from './use-admin-data';
import tokens from '../../../mobile-tokens.json';

// 审核项卡里的照片格：同记录详情与拍照页照片卡（宽高比 1.45、圆角 16、1 px 浅描边），
// 审核要看全图，照片用 contain 不裁切；加载中用照片卡上传中态，失败时危险浅底照片格内给原文案与「重试照片」。
export function ReviewEvidence({ id }: { id: string }) {
  const fetcher = useCallback(() => evidenceUrl(id), [id]);
  const resource = useAdminResource(
    fetcher,
    null as SignedEvidenceResponse | null,
  );
  const [imageFailed, setImageFailed] = useState(false);
  if (resource.error || imageFailed)
    return (
      <View style={[styles.photo, styles.failed]}>
        <ImageOff color={tokens.mobile.dangerText} size={20} />
        <MobileText role="fixed" size="xs" tone="danger">
          {resource.error ?? '照片加载失败。'}
        </MobileText>
        <MobileButton
          disabled={resource.loading}
          onPress={() => {
            setImageFailed(false);
            void resource.load();
          }}
          style={styles.retry}
          variant="secondary"
        >
          重试照片
        </MobileButton>
      </View>
    );
  return resource.data && !resource.loading ? (
    <Image
      accessibilityLabel="检查项现场照片"
      source={{ uri: resource.data.url }}
      resizeMode="contain"
      onError={() => setImageFailed(true)}
      style={styles.photo}
    />
  ) : (
    <MobilePhotoSlot label="照片加载中…" state="uploading" />
  );
}

const styles = {
  photo: {
    aspectRatio: 1.45,
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.photo,
    borderWidth: 1,
    minHeight: 118,
    overflow: 'hidden',
    width: '100%',
  },
  failed: {
    alignItems: 'center',
    backgroundColor: tokens.mobile.dangerTint,
    borderColor: tokens.mobile.danger,
    gap: tokens.mobileSpace.xs,
    justifyContent: 'center',
    padding: tokens.mobileSpace.sm,
  },
  retry: { minWidth: 0, paddingHorizontal: tokens.mobileSpace.md },
} satisfies Record<string, ViewStyle>;
