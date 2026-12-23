import { useState } from 'react';
import {
  Check,
  ClipboardCheck,
  LoaderCircle,
  RotateCcw,
  Search,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/console/confirm-delete-dialog';
import { EmptyIllustration } from '@/components/console/empty-illustration';
import { ErrorBanner } from '@/components/console/error-banner';
import {
  DecisionStatusTag,
  InspectionStatusTag,
  StatusTag,
} from '@/components/console/status-tag';
import {
  QueueSkeleton,
  ReviewItemSkeleton,
} from '@/components/console/skeleton';
import { GallerySection, Specimen, SpecimenGrid } from './kit';

const inspectionStates = [
  'draft',
  'submitted',
  'in_review',
  'passed',
  'rework',
  'failed',
] as const;

const decisionStates = ['pending', 'pass', 'rework', 'fail'] as const;

export function StatesSection() {
  const [danger, setDanger] = useState(false);
  const [typed, setTyped] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyDemo, setBusyDemo] = useState(false);
  return (
    <GallerySection
      id="states"
      title="通用状态组件"
      description="空、加载、出错、确认、提交反馈与状态标签；C12 部分成功本轮不启用（接口无逐对象结果），对照页不摆。"
    >
      <SpecimenGrid className="fw-spec-grid--two">
        <Specimen
          label="C07 空状态 · 主空态（配插画）"
          note="整屏无数据时配插画与可开始动作"
          bodyClassName="fw-spec__body--column"
        >
          <div className="fw-state fw-state--illustrated">
            <EmptyIllustration name="notification" />
            <ClipboardCheck aria-hidden="true" />
            <p>当前没有待人工或今日已判定任务。</p>
            <Button variant="outline" size="sm" className="fw-state__action">
              去看总部看板
            </Button>
          </div>
        </Specimen>
        <Specimen
          label="C07 空状态 · 局部空项 / 筛选无结果"
          note="局部空项不配插画；筛选无结果保留条件并可清除"
          bodyClassName="fw-spec__body--column"
        >
          <p className="fw-state fw-state--local">今天还没有已判定任务。</p>
          <div className="fw-state fw-state--local">
            <Search aria-hidden="true" />
            <p>没有符合「湖滨店」的任务。</p>
            <Button variant="outline" size="sm" className="fw-state__action">
              清除筛选
            </Button>
          </div>
        </Specimen>
        <Specimen
          label="C08 加载 · 首屏 / 保留内容刷新"
          note="首屏 role=status + 文案；刷新时保留旧内容，只 disable 触发按钮"
          bodyClassName="fw-spec__body--column"
        >
          <p className="fw-state" role="status">
            <LoaderCircle className="animate-spin" aria-hidden="true" />
            正在加载审核队列…
          </p>
          <span className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled>
              <LoaderCircle className="animate-spin" aria-hidden="true" />
              刷新队列
            </Button>
            <span className="text-sm text-muted-foreground">
              旧内容保留在下方
            </span>
          </span>
        </Specimen>
        <Specimen
          label="C08 加载 · 骨架屏"
          note="队列行与详情卡两种骨架，结构接近真实内容"
          bodyClassName="fw-spec__body--column"
        >
          <QueueSkeleton rows={2} />
          <ReviewItemSkeleton />
        </Specimen>
        <Specimen
          label="C09 出错 · 页面级 / 字段级 / 可重试"
          note="页面级横幅、字段级 role=alert、局部失败可重试"
          bodyClassName="fw-spec__body--column"
        >
          <ErrorBanner message="加载审核队列失败，请稍后重试。" />
          <ErrorBanner
            variant="field"
            message="打回理由不能为空。"
          />
          <ErrorBanner
            message="照片加载失败。"
            onRetry={() => undefined}
            retryLabel="重新加载"
          />
        </Specimen>
        <Specimen
          label="C10 确认弹窗 · 三种"
          note="焦点落取消；提交中两个按钮都禁用；带输入确认要输入门店名才可确认"
          bodyClassName="fw-spec__body--column"
        >
          <span className="flex flex-wrap gap-2">
            <Button variant="destructive" size="sm" onClick={() => setDanger(true)}>
              危险确认
            </Button>
            <Button variant="outline" size="sm" onClick={() => setTyped(true)}>
              带输入确认
            </Button>
            <Button variant="outline" size="sm" onClick={() => setSubmitting(true)}>
              提交中
            </Button>
          </span>
        </Specimen>
        <Specimen
          label="C11 提交反馈 · 按钮内加载 / 成功 notice"
          note="加载保持尺寸、aria-busy、sr-only 播报；成功 notice 用 aria-live"
          bodyClassName="fw-spec__body--column"
        >
          <span className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              aria-busy={busyDemo}
              onClick={() => setBusyDemo((value) => !value)}
            >
              {busyDemo ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <Check aria-hidden="true" />
              )}
              {busyDemo ? '正在保存…' : '保存修改'}
            </Button>
            <Button size="sm" variant="outline" disabled>
              <RotateCcw aria-hidden="true" />
              禁用态
            </Button>
          </span>
          {busyDemo ? (
            <span className="sr-only" role="status">
              正在保存判定
            </span>
          ) : null}
          <p className="fw-notice" aria-live="polite">
            <Check className="size-4" aria-hidden="true" />
            已保存修改。
          </p>
        </Specimen>
        <Specimen
          label="输入类 · 默认 / 悬停 / 焦点 / 出错 / 禁用"
          note="悬停与焦点边框主色，焦点另加 3px 外发光；出错边框危险色 + aria-invalid"
          bodyClassName="fw-spec__body--column"
        >
          <input className="fw-input" defaultValue="湖滨店" aria-label="门店名称默认" />
          <input className="fw-input is-hover" defaultValue="湖滨店" aria-label="门店名称悬停" />
          <input className="fw-input is-focus" defaultValue="湖滨店" aria-label="门店名称焦点" />
          <input
            className="fw-input is-invalid"
            aria-invalid="true"
            defaultValue=""
            aria-label="门店名称出错"
          />
          <input className="fw-input" disabled defaultValue="湖滨店" aria-label="门店名称禁用" />
          <p className="fw-field-error" role="alert">
            门店名称不能为空。
          </p>
        </Specimen>
      </SpecimenGrid>
      <SpecimenGrid className="fw-spec-grid--one">
        <Specimen
          label="C13 状态标签 · 巡检单 / 判定 / 其他语义"
          note="文字与语义色同时表达；颜色全部取自 Web 语义变量层"
        >
          {inspectionStates.map((status) => (
            <InspectionStatusTag key={status} status={status} />
          ))}
          {decisionStates.map((result) => (
            <DecisionStatusTag key={result} result={result} />
          ))}
          <StatusTag tone="primary">未读</StatusTag>
          <StatusTag tone="muted">已读</StatusTag>
          <StatusTag tone="success">启用</StatusTag>
          <StatusTag tone="muted">已停用</StatusTag>
          <StatusTag tone="warning">待首次改密</StatusTag>
          <StatusTag tone="danger">严重项</StatusTag>
          <StatusTag tone="change">改判</StatusTag>
          <StatusTag tone="neutral">截止时未完成</StatusTag>
        </Specimen>
      </SpecimenGrid>
      <ConfirmDialog
        open={danger}
        onOpenChange={setDanger}
        title="停用门店"
        description="停用后该门店不再产生巡检任务，历史巡检单保留。"
        busy={false}
        error=""
        tone="danger"
        confirmLabel="确认停用"
        busyLabel="正在停用…"
        onConfirm={async () => setDanger(false)}
      />
      <ConfirmDialog
        open={typed}
        onOpenChange={setTyped}
        title="删除模板"
        description="删除后无法恢复，请输入模板名称以确认。"
        busy={false}
        error=""
        tone="danger"
        confirmLabel="确认删除"
        busyLabel="正在删除…"
        requireInput={{
          label: '输入「开店检查」以确认',
          placeholder: '开店检查',
          expected: '开店检查',
        }}
        onConfirm={async () => setTyped(false)}
      />
      <ConfirmDialog
        open={submitting}
        onOpenChange={setSubmitting}
        title="重置密码"
        description="重置后该账号需首次改密才能登录。"
        busy
        error=""
        confirmLabel="确认重置"
        busyLabel="正在重置…"
        onConfirm={async () => undefined}
      />
    </GallerySection>
  );
}
