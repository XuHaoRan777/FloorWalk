import type { ComponentType, ReactNode } from 'react';
import { View } from 'react-native';
import { MobileText } from './manager-ui';
import { MobileListCard } from './mobile-list-card';
import { MobileScoreBadge } from './mobile-score-badge';
import { MobileStatusTag } from './mobile-status-tag';

type SectionProps = {
  id: string;
  title: string;
  layout?: 'row' | 'column';
  children: ReactNode;
};

// FW-056 T02 记录页组件在对照页 `app/dev-components.tsx` 的样张：列表卡片、分数徽标。
// 列表卡片五态照 Figma 178:165（文字照组件页「待处理现场 / 桂花巷店 · 周雨晴」），
// 末张为巡检记录帧 661:3544 的记录卡排法。
export function RecordsComponentSections({
  Section,
}: {
  Section: ComponentType<SectionProps>;
}) {
  return (
    <>
      <Section id="list-card" title="列表卡片 · Figma 178:165" layout="column">
        <View style={{ gap: 8, maxWidth: 350 }}>
          <MobileListCard
            onPress={() => {}}
            subtitle="桂花巷店 · 周雨晴"
            title="待处理现场"
          />
          <MobileListCard
            onPress={() => {}}
            state="selected"
            subtitle="桂花巷店 · 周雨晴"
            title="待处理现场"
          />
          <MobileListCard
            onPress={() => {}}
            previewPressed
            subtitle="桂花巷店 · 周雨晴"
            title="待处理现场"
          />
          <MobileListCard loading onPress={() => {}} title="待处理现场" />
          <MobileListCard
            onPress={() => {}}
            state="error"
            subtitle="桂花巷店 · 周雨晴"
            title="待处理现场"
          />
          <MobileListCard
            onPress={() => {}}
            title="午间运营巡检"
            trailing={<MobileStatusTag status="submitted" label="已提交" />}
          >
            <MobileText role="number" size="sm" tone="muted">
              {'11月24日  任务状态：已提交  分数：100 分'}
            </MobileText>
            <MobileText role="fixed" size="xs" tone="muted">
              提交时间：2026/11/24 12:52
            </MobileText>
          </MobileListCard>
        </View>
      </Section>
      <Section
        id="score-badge"
        title="分数徽标 · Figma 184:4 / 178:221"
        layout="column"
      >
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <MobileScoreBadge result="fail" score={25} />
          <MobileScoreBadge result="pass" score={100} />
          <MobileScoreBadge score={null} />
        </View>
        <View style={{ gap: 8, maxWidth: 350 }}>
          <MobileScoreBadge
            label="巡检分数 · 4 个检查项"
            score={25}
            variant="inline"
          />
          <MobileScoreBadge
            label="巡检分数 · 4 个检查项"
            score={null}
            variant="inline"
          />
        </View>
      </Section>
    </>
  );
}
