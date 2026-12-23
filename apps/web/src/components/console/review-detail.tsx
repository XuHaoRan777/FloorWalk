import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, LoaderCircle, RotateCcw } from 'lucide-react';
import type { InspectionItemDecisionResult, TaskReview } from '@libs/shared';
import { decideTaskItem, getEvidenceUrl, getTaskReview } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { ErrorBanner } from './error-banner';
import { ReviewItemCard, uploadTime } from './review-item-card';
import { getErrorMessage } from './helpers';
import { ChatPanel } from './chat-panel';
import { statusLabel } from './labels';
import { StatusTag, inspectionTone } from './status-tag';
import { ReviewScoreRing } from './review-score-ring';
import { Lightbox, type LightboxPhoto } from './lightbox';
import { FeedbackBanner } from './feedback-banner';
import { Segmented } from './segmented';

export function ReviewDetail({
  initialTask,
  canReview,
  actionsDisabled,
  onBack,
  onReviewed,
  onFeedback,
  feedback,
}: {
  initialTask: TaskReview;
  canReview: boolean;
  actionsDisabled?: boolean;
  onBack: () => void;
  onReviewed: (task: TaskReview) => void;
  onFeedback: (message: string) => void;
  feedback: string;
}) {
  const [task, setTask] = useState(initialTask);
  const [currentItemId, setCurrentItemId] = useState(
    () =>
      initialTask.items.find(
        (item) =>
          item.result === 'pending' && item.aiReviewStatus === 'manual',
      )?.id ?? null,
  );
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [reworkItemId, setReworkItemId] = useState<string | null>(null);
  const [reworkReason, setReworkReason] = useState('');
  const [ringPlayback, setRingPlayback] = useState({ key: 0, active: false });
  const [pendingReviewCompletion, setPendingReviewCompletion] =
    useState<TaskReview | null>(null);
  const [lightboxPhotos, setLightboxPhotos] = useState<LightboxPhoto[]>([]);
  const [lightboxActiveId, setLightboxActiveId] = useState('');
  const [activePanel, setActivePanel] = useState<'items' | 'chat'>('items');
  const [chatMessageCount, setChatMessageCount] = useState(0);
  const activePanelRef = useRef<'items' | 'chat'>('items');
  const lightboxTriggerRef = useRef<HTMLElement | null>(null);
  const updateChatMessageCount = useCallback((count: number) => {
    setChatMessageCount(count);
  }, []);
  const locked = task.decidedAt !== null;
  const status =
    task.inspectionStatus ?? (task.status === 'overdue' ? 'failed' : 'draft');
  useEffect(() => {
    const graceDeadline = new Date(task.dueAt).getTime() + 60 * 60 * 1000;
    const delay = graceDeadline - Date.now();
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.max(0, delay) + 1,
    );
    return () => window.clearTimeout(timer);
  }, [task.dueAt]);
  const reworkAllowed = now < new Date(task.dueAt).getTime() + 60 * 60 * 1000;

  useLayoutEffect(() => {
    if (!currentItemId || activePanelRef.current !== 'items') return;
    const item = document.querySelector<HTMLElement>(
      `[data-review-item-id="${currentItemId}"]`,
    );
    item?.focus({ preventScroll: true });
    const list = item?.closest<HTMLElement>('.fw-review-items-scroll');
    if (item && list) {
      const itemBounds = item.getBoundingClientRect();
      const listBounds = list.getBoundingClientRect();
      if (itemBounds.top < listBounds.top) {
        list.scrollTop += itemBounds.top - listBounds.top;
      } else if (itemBounds.bottom > listBounds.bottom) {
        list.scrollTop += itemBounds.bottom - listBounds.bottom;
      }
    }
  }, [currentItemId]);
  useEffect(() => {
    if (!pendingReviewCompletion || !ringPlayback.active) return;
    const timer = window.setTimeout(() => {
      setRingPlayback((current) => ({ ...current, active: false }));
      setPendingReviewCompletion((taskToAdvance) => {
        if (taskToAdvance) onReviewed(taskToAdvance);
        return null;
      });
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [onReviewed, pendingReviewCompletion, ringPlayback.active]);

  async function refresh() {
    setBusy(true);
    setError('');
    try {
      setTask(await getTaskReview(task.id));
      setRingPlayback((current) => ({ ...current, active: false }));
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  async function decide(
    itemId: string,
    result: InspectionItemDecisionResult,
    reason?: string,
  ) {
    setBusyItemId(itemId);
    setError('');
    onFeedback('');
    try {
      const decision =
        result === 'rework' ? { result, reason: reason ?? '' } : { result };
      const nextTask = await decideTaskItem(task.id, itemId, decision);
      const decidedItem = task.items.find((item) => item.id === itemId);
      const hasPendingManualItem = nextTask.items.some(
        (item) =>
          item.result === 'pending' && item.aiReviewStatus === 'manual',
      );
      setTask(nextTask);
      setCurrentItemId(
        nextTask.items.find(
          (item) =>
            item.result === 'pending' && item.aiReviewStatus === 'manual',
        )?.id ?? null,
      );
      const startedDecision =
        task.decidedAt === null && nextTask.decidedAt !== null;
      const changedDecision = task.decidedAt !== null;
      const reduceMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;
      if (startedDecision || changedDecision) {
        if (reduceMotion) {
          setRingPlayback((current) => ({ ...current, active: false }));
        } else {
          setRingPlayback((current) =>
            current.active
              ? { ...current, active: false }
              : { key: current.key + 1, active: true },
          );
        }
      } else {
        setRingPlayback((current) => ({ ...current, active: false }));
      }
      const title = decidedItem?.title ?? '';
      const managerName = decidedItem?.uploadedByName ?? '';
      const resultName =
        result === 'pass' ? '通过' : result === 'fail' ? '不合格' : '打回';
      onFeedback(
        result === 'rework'
          ? `已打回「${title}」 · 已通知店长${managerName}`
          : startedDecision || changedDecision
            ? `已${changedDecision ? '改判' : '判定'}「${title}」为${resultName} · 整单已判定，已通知店长${managerName}`
            : `已判定「${title}」为${resultName} · 整单待判定 · 截止 ${uploadTime(task.dueAt)} 自动判定`,
      );
      if (
        !hasPendingManualItem &&
        (startedDecision || changedDecision) &&
        !reduceMotion
      ) {
        setPendingReviewCompletion(nextTask);
      } else {
        onReviewed(nextTask);
      }
      if (result === 'rework') {
        setReworkItemId(null);
        setReworkReason('');
      }
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusyItemId(null);
    }
  }

  function finishRingPlayback() {
    setRingPlayback((current) => ({ ...current, active: false }));
    if (pendingReviewCompletion) {
      onReviewed(pendingReviewCompletion);
      setPendingReviewCompletion(null);
    }
  }

  async function openLightbox(
    evidence: TaskReview['items'][number]['evidence'][number],
    trigger: HTMLButtonElement,
  ) {
    lightboxTriggerRef.current = trigger;
    setError('');
    try {
      const allEvidence = task.items.flatMap((item) =>
        item.evidence.map((photo) => ({
          evidence: photo,
          uploadedByName: item.uploadedByName,
        })),
      );
      const photos = await Promise.all(
        allEvidence.map(async ({ evidence: photo, uploadedByName }, index) => ({
          id: photo.id,
          url: (await getEvidenceUrl(photo.id)).url,
          alt: '检查项现场照片',
          uploadedByName,
          index: index + 1,
          total: allEvidence.length,
        })),
      );
      setLightboxPhotos(photos);
      setLightboxActiveId(evidence.id);
    } catch (reason) {
      setError(getErrorMessage(reason));
    }
  }

  return (
    <div className="fw-review-detail">
      {feedback ? (
        <FeedbackBanner
          tone="success"
          title={feedback}
          onDismiss={() => onFeedback('')}
        />
      ) : null}
      <div className="fw-page-heading fw-review-heading min-w-0">
        <div className="fw-review-heading__topline min-w-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="fw-review-heading__back"
          >
            <ArrowLeft aria-hidden="true" />
            返回队列
          </Button>
          <h1
            className="fw-review-heading__title"
            aria-label={task.site.name}
          >
            {task.name || task.templateName}
          </h1>
          <div className="fw-review-heading__controls">
            <StatusTag tone={inspectionTone[status]}>
              {task.inspectionStatus
                ? statusLabel[task.inspectionStatus]
                : locked
                  ? '已判定'
                  : '待判定'}
            </StatusTag>
            <Button
              variant="outline"
              size="icon"
              aria-label="刷新任务"
              title="刷新任务"
              onClick={() => void refresh()}
              disabled={busy}
            >
              <RotateCcw aria-hidden="true" />
            </Button>
          </div>
          <div className="fw-review-heading__score">
            <ReviewScoreRing
              key={ringPlayback.key}
              task={task}
              playing={ringPlayback.active}
              onPlaybackEnd={finishRingPlayback}
            />
          </div>
        </div>
        <p className="fw-review-heading__metadata">
          {task.site.name} · {task.site.code} · {task.taskDate} ·{' '}
          {task.templateName} · 截止 {uploadTime(task.dueAt)}
        </p>
      </div>
      <ErrorBanner message={error} />
      {busy && (
        <div
          className="mb-4 flex items-center gap-2 text-sm text-muted-foreground"
          role="status"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          正在更新任务…
        </div>
      )}
      <Segmented
        ariaLabel="审核详情内容"
        value={activePanel}
        onChange={(panel) => {
          activePanelRef.current = panel as 'items' | 'chat';
          setActivePanel(panel as 'items' | 'chat');
        }}
        items={[
          { value: 'items', label: '检查项' },
          {
            value: 'chat',
            label: `巡检沟通 · ${chatMessageCount} 条`,
          },
        ]}
      />
      <div className="fw-review-detail-content min-w-0">
        <section
          className="fw-review-tab-panel fw-review-items-panel min-w-0"
          aria-label="检查项"
          hidden={activePanel !== 'items'}
        >
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <h2 className="fw-section-title">
              检查项
            </h2>
            <span className="text-sm text-muted-foreground">
              {task.items.filter((item) => item.uploadedAt).length}/
              {task.items.length} 项已上传
              {task.decidedAt ? ` · 判定于 ${uploadTime(task.decidedAt)}` : ''}
            </span>
          </div>
          {task.items.length === 0 ? (
            <div className="fw-state">
              <p>此任务没有可判定的检查项。</p>
            </div>
          ) : (
            <div className="fw-review-items-scroll min-w-0 divide-y divide-rule border-y border-rule">
              {task.items.map((item) => {
                const itemBusy = busyItemId === item.id;
                const canDecide =
                  canReview &&
                  !actionsDisabled &&
                  (locked || item.uploadedAt !== null) &&
                  !busy;
                return (
                  <ReviewItemCard
                    key={item.id}
                    item={item}
                    canReview={canReview}
                    canDecide={canDecide}
                    actionsDisabled={actionsDisabled ?? false}
                    busy={itemBusy}
                    reworkAllowed={reworkAllowed}
                    reworkOpen={reworkItemId === item.id}
                    reworkReason={reworkReason}
                    current={currentItemId === item.id}
                    onOpenEvidence={(evidence, trigger) =>
                      void openLightbox(evidence, trigger)
                    }
                    onReworkReasonChange={setReworkReason}
                    onOpenRework={() => {
                      setReworkItemId(item.id);
                      setReworkReason(item.lastReworkReason ?? '');
                    }}
                    onCancelRework={() => {
                      setReworkItemId(null);
                      setReworkReason('');
                    }}
                    onDecide={(result, reason) =>
                      void decide(item.id, result, reason)
                    }
                  />
                );
              })}
            </div>
          )}
        </section>
        <aside
          className="fw-review-tab-panel fw-review-chat min-w-0"
          aria-label="巡检沟通"
          hidden={activePanel !== 'chat'}
        >
          {task.inspectionId && (
            <ChatPanel
              inspectionId={task.inspectionId}
              onMessageCountChange={updateChatMessageCount}
            />
          )}
        </aside>
      </div>
      <Lightbox
        open={Boolean(lightboxActiveId)}
        onOpenChange={(open) => {
          if (!open) setLightboxActiveId('');
        }}
        photos={lightboxPhotos}
        activeId={lightboxActiveId}
        onActiveChange={setLightboxActiveId}
        returnFocusRef={lightboxTriggerRef}
      />
    </div>
  );
}
