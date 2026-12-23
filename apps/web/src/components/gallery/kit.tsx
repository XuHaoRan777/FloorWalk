import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** 对照页分区外壳：标题 + 一句说明 + 样张区。 */
export function GallerySection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="fw-gallery__section"
      aria-labelledby={`${id}-title`}
    >
      <h2 id={`${id}-title`} className="fw-gallery__title">
        {title}
      </h2>
      <p className="fw-gallery__desc">{description}</p>
      {children}
    </section>
  );
}

/** 单个状态样张：状态名在上、组件在中、口径说明在下。 */
export function Specimen({
  label,
  note,
  className,
  bodyClassName,
  children,
}: {
  label: string;
  note?: string;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('fw-spec', className)}>
      <p className="fw-spec__label">{label}</p>
      <div className={cn('fw-spec__body', bodyClassName)}>{children}</div>
      {note ? <p className="fw-spec__note">{note}</p> : null}
    </div>
  );
}

export function SpecimenGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn('fw-spec-grid', className)}>{children}</div>;
}
