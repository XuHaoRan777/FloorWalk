import { X } from 'lucide-react';

/** 可清除筛选胶囊（D-18）：整体不是按钮，只有右侧关闭按钮可点。 */
export function FilterCapsule({
  label,
  value,
  onClear,
}: {
  label: string;
  value: string;
  onClear: () => void;
}) {
  return (
    <span
      data-slot="filter-capsule"
      className="fw-filter-capsule"
    >
      <span className="fw-filter-capsule__text">
        <span className="fw-filter-capsule__label">{label}</span>
        {'：'}
        <span className="fw-filter-capsule__value">{value}</span>
      </span>
      <button
        type="button"
        className="fw-filter-capsule__clear"
        aria-label={`清除筛选 ${label}`}
        onClick={onClear}
      >
        <X aria-hidden="true" />
      </button>
    </span>
  );
}
