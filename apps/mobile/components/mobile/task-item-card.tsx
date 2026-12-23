import * as ImagePicker from 'expo-image-picker';
import { Camera } from 'lucide-react-native';
import { useState } from 'react';
import {
  TextInput,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import {
  evidenceMimeTypes,
  maxEvidenceSizeBytes,
  type InspectorTaskDetail,
  type InspectionItemSelfAssessment,
} from '@libs/shared';
import { api, ApiError, userFacingError } from '../../lib/api';
import { ErrorBanner } from './error-banner';
import { MobileButton, MobileText } from './manager-ui';
import { MobileStatusTag } from './mobile-status-tag';
import { MobilePhotoSlot } from './manager-task-ui';
import { MobileAssessmentOptions } from './mobile-assessment-options';
import { MobileCriteriaRow } from './mobile-criteria-row';
import { taskItemStyles } from './task-item-card.styles';
import tokens from '../../mobile-tokens.json';

type InspectorTaskItem = InspectorTaskDetail['items'][number];

// FW-053 裁决 #5：未上传的待判项标签与「当前结论」都显示「待提交」（灰标签，帧 697:2 第 3 项），已上传未判「待审」。
function notUploaded(item: InspectorTaskItem) {
  return item.result === 'pending' && !item.uploadedAt;
}

function resultLabel(item: InspectorTaskItem) {
  if (item.result === 'pass') return '通过';
  if (item.result === 'rework') return '打回';
  if (item.result === 'fail') return '不合格';
  return notUploaded(item) ? '待提交' : '待审';
}

function resultStatus(item: InspectorTaskItem) {
  if (item.result === 'pass') return 'passed' as const;
  if (item.result === 'rework') return 'rework' as const;
  if (item.result === 'fail') return 'failed' as const;
  return notUploaded(item) ? ('not_started' as const) : ('pending' as const);
}

export function TaskItemCard({
  taskId,
  item,
  focused = false,
  onLayout,
  timezone,
  canOperate,
  operationLabel,
  onUnauthorized,
  onUploaded,
}: {
  taskId: string;
  item: InspectorTaskItem;
  focused?: boolean;
  onLayout?: (event: LayoutChangeEvent) => void;
  timezone: string;
  canOperate: boolean;
  operationLabel: string;
  onUnauthorized: () => void;
  onUploaded: () => Promise<void>;
}) {
  const [photos, setPhotos] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [note, setNote] = useState('');
  const [selfAssessment, setSelfAssessment] =
    useState<InspectionItemSelfAssessment | null>(
      item.minPhotoCount === 0 ? 'pass' : null,
    );
  const [capturing, setCapturing] = useState(false);
  const [noteFocused, setNoteFocused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const photoShortfall = Math.max(0, item.minPhotoCount - photos.length);
  const noteRequired = item.minPhotoCount === 0;
  const canSubmit =
    canOperate &&
    !busy &&
    !capturing &&
    photoShortfall === 0 &&
    (!noteRequired || note.trim().length > 0) &&
    (noteRequired || selfAssessment !== null);

  async function capturePhoto() {
    if (!canOperate || capturing || busy) return;
    setCapturing(true);
    setError(null);
    try {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve()),
      );
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        cameraType: ImagePicker.CameraType.back,
        allowsEditing: false,
        quality: 0.8,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      const mimeType = asset.mimeType ?? 'image/jpeg';
      if (
        !evidenceMimeTypes.includes(
          mimeType as (typeof evidenceMimeTypes)[number],
        )
      ) {
        setError('仅支持 JPEG 或 PNG 图片。');
        return;
      }
      if (
        asset.fileSize !== undefined &&
        asset.fileSize > maxEvidenceSizeBytes
      ) {
        setError('照片不能超过 10MB。');
        return;
      }
      setPhotos((current) => [...current, asset]);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) onUnauthorized();
      setError(userFacingError(cause));
    } finally {
      setCapturing(false);
    }
  }

  function removePhoto(index: number) {
    setPhotos((current) =>
      current.filter((_photo, photoIndex) => photoIndex !== index),
    );
  }

  async function submit() {
    if (!canSubmit || !selfAssessment) return;
    setBusy(true);
    setError(null);
    try {
      await api.uploadInspectorTaskItem(taskId, item.position, {
        selfAssessment,
        ...(note.trim() ? { note: note.trim() } : {}),
        photos: photos.map((photo, index) => ({
          uri: photo.uri,
          fileName:
            photo.fileName ?? `inspection-${item.position}-${index + 1}.jpg`,
        })),
      });
      setPhotos([]);
      setNote('');
      setSelfAssessment(noteRequired ? 'pass' : null);
      await onUploaded();
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) onUnauthorized();
      setError(userFacingError(cause));
    } finally {
      setBusy(false);
    }
  }

  const operable = canOperate && !busy;
  const uploadedTime = item.uploadedAt
    ? `上传于 ${new Intl.DateTimeFormat('zh-CN', {
        timeZone: timezone,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }).format(new Date(item.uploadedAt))}`
    : '尚无上传时间';

  return (
    <View
      onLayout={onLayout}
      style={[taskItemStyles.item, focused && taskItemStyles.focused]}
      testID={`task-item-${item.position}`}
    >
      <MobileCriteriaRow
        index={item.position}
        title={item.title}
        trailing={
          <MobileStatusTag
            status={resultStatus(item)}
            label={resultLabel(item)}
          />
        }
        variant="inline"
      />
      {item.acceptanceCriteria.trim().length > 0 ? (
        <View style={taskItemStyles.criteria}>
          <MobileText role="fixed" size="sm" tone="muted">
            验收要点：
          </MobileText>
          <MobileText size="sm" tone="foreground">
            {item.acceptanceCriteria}
          </MobileText>
        </View>
      ) : null}

      <View style={taskItemStyles.facts}>
        <MobileText size="sm">
          <MobileText role="fixed" size="sm">
            最少照片：
          </MobileText>
          <MobileText role="number" size="sm">
            {item.minPhotoCount} 张
          </MobileText>
        </MobileText>
        <View style={taskItemStyles.sectionRow}>
          <MobileText size="sm" style={taskItemStyles.shrink}>
            当前结论：{resultLabel(item)}
          </MobileText>
          <MobileText role="fixed" size="xs" style={taskItemStyles.trailingText} tone="muted">
            {operationLabel}
          </MobileText>
        </View>
        <View style={taskItemStyles.sectionRow}>
          <MobileText size="sm" style={taskItemStyles.shrink}>
            {item.uploadedByName
              ? `最后提交：${item.uploadedByName}`
              : '尚未提交'}
          </MobileText>
          <MobileText role="number" size="xs" style={taskItemStyles.trailingText} tone="muted">
            {uploadedTime}
          </MobileText>
        </View>
      </View>

      {item.minPhotoCount > 0 ? (
        <>
          <View style={taskItemStyles.sectionRow}>
            <MobileText role="fixed" size="sm" tone="muted">
              现场照片
            </MobileText>
            <MobileText role="number" size="xs" tone="muted" testID={`photo-count-${item.position}`}>
              {photoShortfall > 0
                ? `还差 ${photoShortfall} 张照片`
                : `已拍 ${photos.length} 张照片`}
            </MobileText>
          </View>
          <View style={taskItemStyles.photoGrid}>
            {photos.map((photo, index) => (
              <View key={`${photo.uri}-${index}`} style={taskItemStyles.photoCell}>
                <MobilePhotoSlot
                  count={`现场照片 ${String(index + 1).padStart(2, '0')}`}
                  label={`${item.position} 项第 ${index + 1} 张现场照片`}
                  onRemove={() => removePhoto(index)}
                  removeDisabled={busy || capturing}
                  removeLabel={`移除第${item.position}项第${index + 1}张照片`}
                  source={{ uri: photo.uri }}
                  state="taken"
                />
              </View>
            ))}
            <View style={taskItemStyles.photoCell}>
              {capturing ? (
                <MobilePhotoSlot label="正在打开相机…" state="uploading" />
              ) : (
                <MobilePhotoSlot
                  accessibilityLabel={`打开相机拍摄第${item.position}项照片`}
                  icon={<Camera color={tokens.mobile.primary} size={22} />}
                  label={photoShortfall > 0 ? '拍摄照片' : '继续拍照'}
                  disabled={!canOperate || busy}
                  onPress={() => void capturePhoto()}
                  state="empty"
                  testID={`capture-item-${item.position}`}
                />
              )}
            </View>
          </View>
          <View style={taskItemStyles.assessment}>
            <MobileText role="fixed" size="sm" tone="muted">
              店长自评
            </MobileText>
            <MobileAssessmentOptions
              disabled={!operable}
              onChange={setSelfAssessment}
              options={(['pass', 'fail'] as const).map((assessment) => {
                const label = assessment === 'pass' ? '自评合格' : '自评不合格';
                return {
                  value: assessment,
                  label,
                  accessibilityLabel: `${label}第${item.position}项`,
                  testID: `assess-${assessment}-${item.position}`,
                };
              })}
              value={selfAssessment}
            />
          </View>
          {selfAssessment === null ? (
            <MobileText size="sm" tone="muted">
              请选择自评结果。
            </MobileText>
          ) : null}
        </>
      ) : (
        <MobileText size="sm" tone="muted">
          此项不需照片，填写备注后提交。
        </MobileText>
      )}

      <TextInput
        accessibilityLabel={`第${item.position}项备注`}
        editable={canOperate && !busy && !capturing}
        multiline
        onChangeText={setNote}
        onFocus={() => setNoteFocused(true)}
        onBlur={() => setNoteFocused(false)}
        placeholder={noteRequired ? '请填写检查备注' : '添加备注（可选）'}
        placeholderTextColor={tokens.mobile.disabledForeground}
        style={[
          taskItemStyles.noteInput,
          noteFocused && taskItemStyles.focusedInput,
          (!canOperate || busy || capturing) && taskItemStyles.disabledInput,
        ]}
        value={note}
      />
      <ErrorBanner message={error} />
      <MobileButton
        disabled={!canSubmit && !busy}
        loading={busy}
        onPress={() => void submit()}
        testID={`submit-item-${item.position}`}
        style={taskItemStyles.submitButton}
      >
        {busy ? '提交中…' : `提交第 ${item.position} 项`}
      </MobileButton>
    </View>
  );
}
