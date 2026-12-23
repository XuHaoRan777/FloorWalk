import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FeedbackBanner } from '@/components/console/feedback-banner';
import { FilterCapsule } from '@/components/console/filter-capsule';
import { ReviewScoreRing } from '@/components/console/review-score-ring';
import { Segmented } from '@/components/console/segmented';
import { InspectionStatusTag } from '@/components/console/status-tag';
import { TaskListRow } from '@/components/console/task-list-row';
import { makeItem, makeTask } from './fixtures';
import { GallerySection, Specimen, SpecimenGrid } from './kit';

const decided = '2026-12-01T09:40:00.000Z';

const rings = [
  { label: '未判定', task: makeTask() },
  {
    label: '部分判定',
    task: makeTask({
      items: [
        makeItem(1, '门头灯箱', { result: 'pass' }),
        makeItem(2, '冷柜温度'),
      ],
    }),
  },
  {
    label: '整单通过',
    task: makeTask({
      score: 100,
      decidedAt: decided,
      inspectionStatus: 'passed',
      items: [
        makeItem(1, '门头灯箱', { result: 'pass' }),
        makeItem(2, '冷柜温度', { result: 'pass' }),
      ],
    }),
  },
  {
    label: '整单不合格',
    task: makeTask({
      score: 50,
      decidedAt: decided,
      inspectionStatus: 'failed',
      items: [
        makeItem(1, '门头灯箱', { result: 'pass' }),
        makeItem(2, '冷柜温度', { result: 'fail' }),
      ],
    }),
  },
];

const rowStates = [
  { label: '默认', className: '', current: false },
  { label: '悬停', className: 'is-hover', current: false },
  { label: '当前行', className: 'is-current', current: true },
  { label: '键盘焦点', className: 'is-focus', current: false },
];

export function ReviewSection() {
  const [segment, setSegment] = useState('manual');
  const [filtered, setFiltered] = useState(true);
  return (
    <GallerySection
      id="review"
      title="首片组件 · 队列侧"
      description="列表行、队列分段、筛选胶囊、分数环与判定反馈横幅；真实数据接线在 FW-055，这里只摆组件与状态。"
    >
      <SpecimenGrid className="fw-spec-grid--one">
        <Specimen
          label="C16 可点列表行 · 四种交互态"
          note="整行仍是 button；悬停中性底 + 左 2px 主色条，当前行浅主底 + 主色文字"
          bodyClassName="fw-spec__body--column"
        >
          {rowStates.map((state) => (
            <TaskListRow
              key={state.label}
              title={state.label}
              subtitle="YP-001 · 开店检查 · 2026-12-01 · 提交于 09:24"
              reason="冷柜温度：照片偏暗，温度标签不可读。"
              score="待判定"
              status={<InspectionStatusTag status="submitted" />}
              actionLabel="查看任务"
              current={state.current}
              className={state.className}
              onClick={() => undefined}
            />
          ))}
        </Specimen>
      </SpecimenGrid>
      <SpecimenGrid className="fw-spec-grid--two">
        <Specimen
          label="队列分段 · 待人工 / 今天已判定"
          note="role=group + button + aria-pressed（D-13）；切换不重挂载整块内容"
          bodyClassName="fw-spec__body--column"
        >
          <Segmented
            ariaLabel="审核队列分段"
            value={segment}
            onChange={setSegment}
            items={[
              { value: 'manual', label: '待人工', count: 3 },
              { value: 'decided', label: '今天已判定', count: 5 },
            ]}
          />
          <span className="text-sm text-muted-foreground">
            当前分段：{segment === 'manual' ? '待人工' : '今天已判定'}
          </span>
        </Specimen>
        <Specimen
          label="筛选胶囊 · 可清除"
          note="看板门店行下钻后出现；关闭按钮有独立可访问名"
          bodyClassName="fw-spec__body--column"
        >
          {filtered ? (
            <span>
              <FilterCapsule
                label="门店"
                value="云畔咖啡 · 湖滨店"
                onClear={() => setFiltered(false)}
              />
            </span>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setFiltered(true)}>
              恢复筛选
            </Button>
          )}
        </Specimen>
        <Specimen
          label="C22 分数环 · 四种状态"
          note="播放逻辑与 aria-label「审核评分…」不动，只换色板；大数字用文楷 Regular"
        >
          {rings.map((ring) => (
            <span key={ring.label} className="fw-ring-demo">
              <ReviewScoreRing
                task={ring.task}
                playing={false}
                onPlaybackEnd={() => undefined}
              />
              <span className="fw-ring-demo__label">{ring.label}</span>
            </span>
          ))}
        </Specimen>
        <Specimen
          label="判定反馈横幅 · 四种语义"
          note="文案由调用方给；正式文案在 FW-055 接线时定"
          bodyClassName="fw-spec__body--column"
        >
          <FeedbackBanner tone="success" title="已判定：通过" />
          <FeedbackBanner
            tone="warning"
            title="已判定：打回"
            description="门店会收到重传通知。"
          />
          <FeedbackBanner
            tone="danger"
            title="已判定：不合格"
            action={<Button variant="outline" size="sm">查看任务</Button>}
          />
          <FeedbackBanner
            tone="info"
            title="整单待判定 · 截止 10:00 自动判定"
            onDismiss={() => undefined}
          />
        </Specimen>
      </SpecimenGrid>
    </GallerySection>
  );
}
