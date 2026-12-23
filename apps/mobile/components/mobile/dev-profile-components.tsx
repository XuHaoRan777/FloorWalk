import type { ComponentType, ReactNode } from 'react';
import { View } from 'react-native';
import { MobileAvatar } from './mobile-avatar';
import { ConfirmAction } from './mobile-confirm-action';
import { MobileText } from './manager-ui';
import tokens from '../../mobile-tokens.json';

type SectionProps = {
  id: string;
  title: string;
  layout?: 'row' | 'column';
  children: ReactNode;
};

// FW-057 T03 头像、确认弹窗在对照页 `app/dev-components.tsx` 的样张。
// 头像 249:30（总览 249:379）：文字/图片 × 小 32 / 大 48；状态取代码实有的空（文字头像）、已设置、上传中、加载失败。
// 图片用合成色块图（mobile-design.md「应用、测试和取证使用合成照片」）。
// 确认弹窗 250:17：代码是原位展开（ConfirmAction），裁决 #6 入口为危险色文字链接；
// 样张文字照帧 709:3768（删除方案）与 290:783（重新启用，普通确认）。
const specimenImage =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAQCAIAAACDRijCAAAAg0lEQVR42mM8sSqKgYGBgYGhdoMuMwMrMwNrbcBJiEj/Bm+ISHbAaohIJUxNI0xNN0wNEwOVwOAziLGnqQfCMtT4DfHtyRu/ISLOGpIQke037kJEdGFqzsLU2MPUDOMwYrHROIeUjhiYGRhqA6AiHRu8ISLZMJFKmJpGDDWj6WhEpyMAKrAymb94yP4AAAAASUVORK5CYII=';

const avatarStates = [
  { id: 'empty', label: '空（文字）', uri: null, failed: false, uploading: false },
  { id: 'set', label: '已设置', uri: specimenImage, failed: false, uploading: false },
  { id: 'uploading', label: '上传中', uri: specimenImage, failed: false, uploading: true },
  { id: 'failed', label: '加载失败', uri: specimenImage, failed: true, uploading: false },
] as const;

function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.labeled}>
      {children}
      <MobileText size="xs" tone="muted">
        {label}
      </MobileText>
    </View>
  );
}

export function ProfileComponentSections({
  Section,
}: {
  Section: ComponentType<SectionProps>;
}) {
  return (
    <>
      <Section id="avatar" title="头像 · Figma 249:30 / 249:379" layout="column">
        {(['lg', 'sm'] as const).map((size) => (
          <View key={size} style={styles.avatarRow}>
            {avatarStates.map((state) => (
              <Labeled key={state.id} label={`${state.label} · ${size === 'lg' ? 48 : 32}`}>
                <MobileAvatar
                  failed={state.failed}
                  name="陈晓宁"
                  size={size}
                  uploading={state.uploading}
                  uri={state.uri}
                />
              </Labeled>
            ))}
          </View>
        ))}
      </Section>
      <Section id="confirm-dialog" title="确认弹窗（原位确认）· Figma 250:17 / 250:383" layout="column">
        <View style={styles.confirmCard}>
          <MobileText size="xs" tone="muted">入口 · 危险文字链接（裁决 #6）</MobileText>
          <ConfirmAction
            detail="删除「早班延长巡检」？被门店选用的方案不能删除。"
            label="删除方案"
            onConfirm={() => {}}
          />
        </View>
        <View style={styles.confirmCard}>
          <MobileText size="xs" tone="muted">展开 · 危险确认（帧 709:3768）</MobileText>
          <ConfirmAction
            detail="删除「早班延长巡检」？被门店选用的方案不能删除。"
            label="删除方案"
            onConfirm={() => {}}
            previewConfirming
          />
        </View>
        <View style={styles.confirmCard}>
          <MobileText size="xs" tone="muted">展开 · 普通确认（帧 290:783）</MobileText>
          <ConfirmAction
            detail="确定重新启用「陈晓宁」？"
            label="重新启用"
            onConfirm={() => {}}
            previewConfirming
            tone="primary"
          />
        </View>
        <View style={styles.confirmCard}>
          <MobileText size="xs" tone="muted">提交中 · 禁用</MobileText>
          <ConfirmAction
            detail="删除「早班延长巡检」？被门店选用的方案不能删除。"
            disabled
            label="删除方案"
            onConfirm={() => {}}
            previewConfirming
          />
        </View>
      </Section>
    </>
  );
}

const styles = {
  avatarRow: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.mobileSpace.lg },
  labeled: { alignItems: 'center', gap: tokens.mobileSpace.xs, minWidth: 64 },
  confirmCard: {
    backgroundColor: tokens.mobile.surface,
    borderColor: tokens.mobile.border,
    borderRadius: tokens.mobileRadius.card,
    borderWidth: 1,
    gap: tokens.mobileSpace.sm,
    maxWidth: 350,
    padding: tokens.mobileSpace.lg,
  },
} as const;
