import type { ReactNode } from 'react';

/** C03 页头：标题 / 筛选 / 主操作单排；保留 .fw-page-heading 与其中的 h1（D-12）。 */
export function PageHeader({
  title,
  description,
  filters,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  filters?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="fw-page-heading fw-page-header">
      <div className="fw-page-header__title">
        <h1 className="break-all">{title}</h1>
        {description ? <p>{description}</p> : null}
      </div>
      {filters ? (
        <div className="fw-page-header__filters">{filters}</div>
      ) : null}
      {actions ? (
        <div className="fw-page-header__actions">{actions}</div>
      ) : null}
    </div>
  );
}
