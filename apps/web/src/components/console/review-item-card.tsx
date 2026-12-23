import { useRef } from 'react';
import type { InspectionItemDecisionResult, TaskReview } from '@libs/shared';
import { Check, RotateCcw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EvidenceImage } from './evidence-image';
import { InlineExpand } from './inline-expand';
import { DecisionStatusTag } from './status-tag';

export function uploadTime(value: string | null) {
  if (!value) return '未上传';
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));
}

/** C43 审核项卡：编号/标题/标签头、元信息、验收要点、AI 理由、照片、判定条。 */
export function ReviewItemCard({
  item,
  canReview,
  canDecide,
  actionsDisabled = false,
  busy,
  reworkAllowed,
  reworkOpen,
  reworkReason,
  onReworkReasonChange,
  onOpenRework,
  onCancelRework,
  onDecide,
  current = false,
  onOpenEvidence,
  evidenceSrc,
}: {
  item: TaskReview['items'][number];
  canReview: boolean;
  canDecide: boolean;
  actionsDisabled?: boolean;
  busy: boolean;
  reworkAllowed: boolean;
  reworkOpen: boolean;
  reworkReason: string;
  onReworkReasonChange: (value: string) => void;
  onOpenRework: () => void;
  onCancelRework: () => void;
  onDecide: (result: InspectionItemDecisionResult, reason?: string) => void;
  current?: boolean;
  onOpenEvidence?: (
    evidence: TaskReview['items'][number]['evidence'][number],
    trigger: HTMLButtonElement,
  ) => void;
  evidenceSrc?: string;
}) {
  const reworkTrigger = useRef<HTMLButtonElement>(null);
  return (
    <article
      data-review-item-id={item.id}
      data-current={current ? 'true' : undefined}
      tabIndex={-1}
      className="fw-review-item min-w-0 py-4 first:pt-0"
    >
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-all font-medium">
            {item.position}. {item.title}
            {item.critical ? ' · 严重项' : ''}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {item.minPhotoCount > 0
              ? `至少 ${item.minPhotoCount} 张照片`
              : '可不上传照片，需填写备注'}
            {item.incomplete ? ' · 截止时未完成' : ''}
          </p>
          <p className="mt-2 break-all text-sm text-muted-foreground">
            {item.uploadedByName ?? '系统'} · 上传于{' '}
            {uploadTime(item.uploadedAt)}
            {item.selfAssessment
              ? ` · 自评${item.selfAssessment === 'pass' ? '通过' : '不通过'}`
              : ''}
          </p>
        </div>
        <DecisionStatusTag result={item.result} />
      </div>
      {item.acceptanceCriteria && (
        <p className="mt-3 break-all text-sm text-muted-foreground">
          验收要点：{item.acceptanceCriteria}
        </p>
      )}
      {item.aiReason && (
        <p className="mt-3 break-all border-l-2 border-primary bg-raised px-3 py-2 text-sm">
          AI 理由：{item.aiReason}
        </p>
      )}
      {item.lastReworkReason && (
        <p className="mt-3 break-all border-l-2 border-warning bg-raised px-3 py-2 text-sm">
          打回理由：{item.lastReworkReason}
        </p>
      )}
      {item.note && (
        <p className="mt-3 break-all border-l-2 border-primary bg-raised px-3 py-2 text-sm">
          备注：{item.note}
        </p>
      )}
      {item.evidence.length > 0 && (
        <div className="mt-3 grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3">
          {item.evidence.map((evidence) => (
            <EvidenceImage
              key={evidence.id}
              evidence={evidence}
              src={evidenceSrc}
              onOpen={(trigger) => onOpenEvidence?.(evidence, trigger)}
            />
          ))}
        </div>
      )}
      {canReview && (
        <div
          className="mt-4 flex flex-wrap gap-2"
          aria-label={`${item.title}判定`}
        >
          <Button
            size="sm"
            onClick={() => onDecide('pass')}
            disabled={
              !canDecide || busy || item.result === 'pass'
            }
          >
            <Check aria-hidden="true" />
            通过
          </Button>
          <Button
            size="sm"
            variant="outline"
            ref={reworkTrigger}
            onClick={onOpenRework}
            disabled={
              !canDecide ||
              !reworkAllowed ||
              busy ||
              item.result === 'rework'
            }
          >
            <RotateCcw aria-hidden="true" />
            打回
          </Button>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => onDecide('fail')}
            disabled={
              !canDecide || busy || item.result === 'fail'
            }
          >
            <X aria-hidden="true" />
            不合格
          </Button>
        </div>
      )}
      {canReview && (
        <InlineExpand
          open={reworkOpen}
          label="填写打回原因"
          triggerRef={reworkTrigger}
          onCancel={onCancelRework}
          className="mt-3"
        >
          <div className="space-y-2">
          <label className="grid gap-1.5 text-sm font-medium">
            打回理由
            <textarea
              rows={3}
              className="w-full min-w-0 rounded-md border bg-background px-3 py-2 font-normal"
              disabled={actionsDisabled}
              value={reworkReason}
              onChange={(event) =>
                onReworkReasonChange(event.target.value)
              }
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() =>
                onDecide('rework', reworkReason)
              }
              disabled={
                !reworkReason.trim() ||
                !canDecide ||
                !reworkAllowed ||
                busy
              }
            >
              确认打回
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={onCancelRework}
              disabled={busy}
            >
              取消
            </Button>
          </div>
          </div>
        </InlineExpand>
      )}
      {canReview &&
        !actionsDisabled &&
        !canDecide &&
        item.uploadedAt === null && (
        <p className="mt-2 text-sm text-muted-foreground">
          未上传，上传后可判定
        </p>
        )}
      {busy && (
        <span className="sr-only" role="status">
          正在保存判定
        </span>
      )}
    </article>
  );
}
