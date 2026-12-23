import { Camera } from 'lucide-react-native';
import type { ComponentType, ReactNode } from 'react';
import { View } from 'react-native';
import { MobilePhotoSlot } from './manager-task-ui';
import { MobileActionBar } from './mobile-action-bar';
import {
  MobileAssessmentOptions,
  type MobileAssessmentValue,
} from './mobile-assessment-options';
import { MobileCriteriaRow } from './mobile-criteria-row';
import { MobileStatusTag } from './mobile-status-tag';
import tokens from '../../mobile-tokens.json';

type SectionProps = {
  id: string;
  title: string;
  layout?: 'row' | 'column';
  children: ReactNode;
};

// FW-056 拍照页组件在对照页 `app/dev-components.tsx` 的样张：照片卡、检查项行、自评选项、底部操作栏。
// 照片卡样张用合成色块图（mobile-design.md「应用、测试和取证使用合成照片」），不用图库照片。
const specimenPhoto = {
  uri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAQCAIAAACDRijCAAAAg0lEQVR42mM8sSqKgYGBgYGhdoMuMwMrMwNrbcBJiEj/Bm+ISHbAaohIJUxNI0xNN0wNEwOVwOAziLGnqQfCMtT4DfHtyRu/ISLOGpIQke037kJEdGFqzsLU2MPUDOMwYrHROIeUjhiYGRhqA6AiHRu8ISLZMJFKmJpGDDWj6WhEpyMAKrAymb94yP4AAAAASUVORK5CYII=',
};
const assessmentOptions = [
  { value: 'pass', label: '自评合格' },
  { value: 'fail', label: '自评不合格' },
] as const;
const assessmentStates: { id: string; value: MobileAssessmentValue | null; disabled?: boolean; focused?: MobileAssessmentValue }[] = [
  { id: 'unselected', value: null },
  { id: 'pass', value: 'pass' },
  { id: 'fail', value: 'fail' },
  { id: 'focused', value: null, focused: 'pass' },
  { id: 'disabled', value: null, disabled: true },
];
export function CaptureComponentSections({
  Section,
}: {
  Section: ComponentType<SectionProps>;
}) {
  return (
    <>
      <Section id="photo-card" title="照片卡 · Figma 210:6 / 694:62" layout="column">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, maxWidth: 350 }}>
          <MobilePhotoSlot
            count="现场照片 01"
            label="冷柜陈列示例照片"
            onRemove={() => {}}
            removeLabel="移除第1项第1张照片"
            source={specimenPhoto}
            state="taken"
            style={{ width: 165 }}
          />
          <MobilePhotoSlot
            icon={<Camera color={tokens.mobile.primary} size={22} />}
            label="拍摄照片"
            onPress={() => {}}
            state="empty"
            style={{ width: 165 }}
          />
          <MobilePhotoSlot
            icon={<Camera color={tokens.mobile.primary} size={22} />}
            label="继续拍照"
            onPress={() => {}}
            state="empty"
            style={{ width: 165 }}
          />
          <MobilePhotoSlot state="uploading" style={{ width: 165 }} />
          <MobilePhotoSlot onRetry={() => {}} state="failed" style={{ width: 165 }} />
          <MobilePhotoSlot onRetry={() => {}} state="image-failed" style={{ width: 165 }} />
        </View>
      </Section>
      <Section id="criteria-row" title="检查项行 · Figma 239:328" layout="column">
        <View style={{ gap: 8, maxWidth: 350 }}>
          <MobileCriteriaRow first index={1} title="货架陈列整齐" description="商品正面朝外，价签清晰可见" />
          <MobileCriteriaRow first index={1} state="current" title="货架陈列整齐" description="商品正面朝外，价签清晰可见" />
          <MobileCriteriaRow first index={1} state="completed" title="货架陈列整齐" description="商品正面朝外，价签清晰可见" />
          <MobileCriteriaRow
            index={2}
            title="冷柜陈列"
            trailing={<MobileStatusTag status="pending" />}
            variant="inline"
          />
          <MobileCriteriaRow
            index={1}
            title="货架补货"
            trailing={<MobileStatusTag status="passed" />}
            variant="inline"
          />
        </View>
      </Section>
      <Section id="assessment-options" title="自评选项 · Figma 694:85" layout="column">
        <View style={{ gap: 8, maxWidth: 350 }}>
          {assessmentStates.map((state) => (
            <MobileAssessmentOptions
              key={state.id}
              disabled={state.disabled}
              onChange={() => {}}
              options={assessmentOptions}
              previewFocused={state.focused}
              value={state.value}
            />
          ))}
        </View>
      </Section>
      <Section id="action-bar" title="底部操作栏 · Figma 230:2" layout="column">
        <View style={{ gap: 8, maxWidth: 358 }}>
          <MobileActionBar
            meta="照片草稿 · 冷柜陈列 2 张"
            metaTrailing="需逐项提交"
            primary={{ label: '提交照片与自评', onPress: () => {} }}
          />
          <MobileActionBar
            primary={{ label: '提交照片与自评', onPress: () => {} }}
            secondary={{ label: '稍后处理', onPress: () => {} }}
          />
          <MobileActionBar loading primary={{ label: '正在提交', onPress: () => {} }} />
          <MobileActionBar disabled primary={{ label: '暂不可提交', onPress: () => {} }} />
          <MobileActionBar
            meta="照片草稿 · 冷柜陈列 2 张"
            metaTrailing="需逐项提交"
            previewSafeArea
            primary={{ label: '提交照片与自评', onPress: () => {} }}
          />
        </View>
      </Section>
    </>
  );
}
