import { cn } from '@/lib/utils';

/** C08 骨架屏：结构接近真实内容，减少加载完成后的跳动。 */
export function Skeleton({ className }: { className?: string }) {
  return <span className={cn('fw-skeleton', className)} aria-hidden="true" />;
}

export function QueueRowSkeleton() {
  return (
    <div className="fw-skeleton-row">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-3 w-64" />
      <Skeleton className="h-3 w-full max-w-md" />
    </div>
  );
}

export function ReviewItemSkeleton() {
  return (
    <div className="fw-skeleton-card">
      <Skeleton className="h-4 w-52" />
      <Skeleton className="h-3 w-40" />
      <Skeleton className="h-3 w-full" />
      <div className="flex gap-2">
        <Skeleton className="h-20 w-28" />
        <Skeleton className="h-20 w-28" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-24" />
      </div>
    </div>
  );
}

export function QueueSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-label="正在加载审核队列…">
      {Array.from({ length: rows }, (_, index) => (
        <QueueRowSkeleton key={index} />
      ))}
      <span className="sr-only">正在加载审核队列…</span>
    </div>
  );
}
