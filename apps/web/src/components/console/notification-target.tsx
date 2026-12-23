import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, LoaderCircle } from 'lucide-react';
import type { Notification, TaskReview } from '@libs/shared';
import type { InspectionDetail } from '@/lib/api';
import { getInspection, getTaskReview } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { ChatPanel } from './chat-panel';
import { EvidenceImage } from './evidence-image';
import { ErrorBanner } from './error-banner';
import { getErrorMessage } from './helpers';
import { ReviewDetail } from './review-detail';
import { Segmented } from './segmented';
import { DecisionStatusTag, StatusTag } from './status-tag';

export function NotificationTarget({
  notification,
  canReview,
  onBack,
  onReviewed,
  onFeedback,
  feedback,
}: {
  notification: Notification;
  canReview: boolean;
  onBack: () => void;
  onReviewed: () => void;
  onFeedback: (message: string) => void;
  feedback: string;
}) {
  const [review, setReview] = useState<TaskReview | null>(null);
  const [inspection, setInspection] = useState<InspectionDetail | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [activePanel, setActivePanel] = useState<'items' | 'chat'>(
    notification.type === 'chat_message' ? 'chat' : 'items',
  );
  const [chatMessageCount, setChatMessageCount] = useState(0);
  const updateChatMessageCount = useCallback((count: number) => {
    setChatMessageCount(count);
  }, []);

  useEffect(() => {
    setActivePanel(notification.type === 'chat_message' ? 'chat' : 'items');
    setChatMessageCount(0);
  }, [notification.id, notification.type]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setReview(null);
    setInspection(null);
    const load = async () => {
      try {
        if (canReview && notification.type !== 'chat_message') {
          const result = await getTaskReview(notification.payload.taskId);
          if (active) setReview(result);
        } else if ('inspectionId' in notification.payload) {
          const result = await getInspection(notification.payload.inspectionId);
          if (active) setInspection(result);
        } else {
          throw new Error('此通知没有可访问的巡检详情。');
        }
      } catch (reason) {
        if (active) setError(getErrorMessage(reason));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [canReview, notification]);

  if (review)
    return (
      <ReviewDetail
        initialTask={review}
        canReview={canReview}
        onBack={onBack}
        onReviewed={onReviewed}
        onFeedback={onFeedback}
        feedback={feedback}
      />
    );

  const backButton = (
    <Button
      variant="ghost"
      size="sm"
      onClick={onBack}
      className="fw-review-heading__back"
    >
      <ArrowLeft aria-hidden="true" />
      返回通知
    </Button>
  );

  if (loading)
    return (
      <div className="fw-notification-target">
        <p role="status" className="fw-notification-target__status">
          <LoaderCircle className="animate-spin" aria-hidden="true" />
          正在加载巡检…
        </p>
      </div>
    );

  if (!inspection)
    return (
      <div className="fw-notification-target">
        <div className="fw-notification-target__back">{backButton}</div>
        <ErrorBanner message={error || '巡检详情暂不可用。'} />
      </div>
    );

  const chat = notification.type === 'chat_message';
  const notificationContext =
    notification.type === 'item_rework'
      ? `打回理由：${notification.payload.reason}`
      : notification.type === 'inspection_decided'
        ? `整单${notification.payload.status === 'passed' ? '通过' : '不合格'}，${notification.payload.score} 分`
        : 'position' in notification.payload
          ? `第 ${notification.payload.position} 项`
          : null;
  return (
    <div className="fw-notification-target">
      <div className="fw-page-heading fw-review-heading min-w-0">
        <div className="fw-notification-target__topline min-w-0">
          {backButton}
          <h1 className="fw-review-heading__title">巡检详情</h1>
          <div className="fw-review-heading__controls">
            <StatusTag
              tone={
                inspection.status === 'passed'
                  ? 'success'
                  : inspection.status === 'failed'
                    ? 'danger'
                    : 'primary'
              }
            >
              {inspection.status === 'passed'
                ? '通过'
                : inspection.status === 'failed'
                  ? '不合格'
                  : '进行中'}
            </StatusTag>
            {inspection.score !== null && (
              <span className="fw-notification-target__score">
                · {inspection.score} 分
              </span>
            )}
          </div>
        </div>
        <p className="fw-review-heading__metadata">
          {inspection.site.code} · {inspection.site.name}
        </p>
      </div>
      {notificationContext && (
        <p
          className="fw-notification-target__context break-all px-3 py-2 text-sm"
          data-tone={
            notification.type === 'item_rework'
              ? 'warning'
              : notification.type === 'inspection_decided'
                ? notification.payload.status === 'passed'
                  ? 'success'
                  : 'danger'
                : 'primary'
          }
        >
          {notificationContext}
        </p>
      )}
      {chat && (
        <Segmented
          ariaLabel="巡检详情内容"
          value={activePanel}
          onChange={(panel) =>
            setActivePanel(panel as 'items' | 'chat')
          }
          items={[
            { value: 'items', label: '检查项' },
            {
              value: 'chat',
              label: `巡检沟通 · ${chatMessageCount} 条`,
            },
          ]}
        />
      )}
      {(!chat || activePanel === 'items') && (
        <section
          className="fw-notification-target__items min-w-0 divide-y divide-rule border-y border-rule"
          aria-label="检查项"
        >
          {inspection.items.map((item) => (
            <article key={item.id} className="fw-notification-target__item">
              <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                <h2 className="min-w-0 break-all">
                  {item.position}. {item.title}
                </h2>
                <span className="fw-notification-target__tags">
                  <DecisionStatusTag result={item.result} />
                  {item.critical && <StatusTag tone="danger">严重项</StatusTag>}
                </span>
              </div>
              {item.note && (
                <p className="mt-3 break-all border-l-2 border-primary bg-raised px-3 py-2 text-sm">
                  {item.note}
                </p>
              )}
              {item.evidence.length > 0 && (
                <div className="mt-3 grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3">
                  {item.evidence.map((evidence) => (
                    <EvidenceImage key={evidence.id} evidence={evidence} />
                  ))}
                </div>
              )}
            </article>
          ))}
        </section>
      )}
      {chat && (
        <section hidden={activePanel !== 'chat'} aria-label="巡检沟通">
          <ChatPanel
            inspectionId={inspection.id}
            onMessageCountChange={updateChatMessageCount}
          />
        </section>
      )}
    </div>
  );
}
