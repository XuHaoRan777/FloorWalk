import type { TaskReview } from '@libs/shared';
import { QueueView } from './queue-view';
import { ReviewDetail } from './review-detail';

export function ReviewWorkspace({
  canReview,
  actionsDisabled,
  manualQueue,
  decidedToday,
  loading,
  error,
  onRefresh,
  siteFilter,
  onClearSiteFilter,
  selectedTask,
  onSelectTask,
  onBack,
  onReviewed,
  feedback,
  onFeedback,
}: {
  canReview: boolean;
  actionsDisabled: boolean;
  manualQueue: TaskReview[];
  decidedToday: TaskReview[];
  loading: boolean;
  error: string;
  onRefresh: () => void;
  siteFilter: { id: string; name: string } | null;
  onClearSiteFilter: () => void;
  selectedTask: TaskReview | null;
  onSelectTask: (task: TaskReview) => void;
  onBack: () => void;
  onReviewed: (task: TaskReview) => void;
  feedback: string;
  onFeedback: (message: string) => void;
}) {
  return (
    <div
      className={`fw-web-next fw-review-workspace${selectedTask ? '' : ' fw-review-workspace--queue-only'}`}
    >
      <QueueView
        canReview={canReview}
        manualQueue={manualQueue}
        decidedToday={decidedToday}
        loading={loading}
        error={error}
        onRefresh={onRefresh}
        siteFilter={siteFilter}
        onClearSiteFilter={onClearSiteFilter}
        selectedTaskId={selectedTask?.id ?? null}
        onSelect={onSelectTask}
      />
      {selectedTask ? (
        <div className="fw-review-detail-column">
          <ReviewDetail
            key={selectedTask.id}
            initialTask={selectedTask}
            canReview={canReview}
            actionsDisabled={actionsDisabled}
            onBack={onBack}
            onReviewed={onReviewed}
            onFeedback={onFeedback}
            feedback={feedback}
          />
        </div>
      ) : null}
    </div>
  );
}
