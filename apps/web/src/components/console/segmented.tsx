
export type SegmentedItem = {
  value: string;
  label: string;
  count?: number;
};

/** 队列分段切换（D-13）：group + button + aria-pressed，不用 tab/tablist。
    只渲染分段条本身，选中不重挂载内容；皮肤在 styles/web-overlays.css。 */
export function Segmented({
  items,
  value,
  onChange,
  ariaLabel,
}: {
  items: SegmentedItem[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      data-slot="segmented"
      className="fw-segmented"
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        if (items.length === 0) return;
        const focusedValue = (event.target as HTMLElement)
          .closest<HTMLButtonElement>('[data-segmented-value]')
          ?.dataset.segmentedValue;
        const currentIndex = items.findIndex(
          (item) => item.value === (focusedValue ?? value),
        );
        const direction = event.key === 'ArrowRight' ? 1 : -1;
        const nextIndex =
          (currentIndex + direction + items.length) % items.length;
        const nextItem = items[nextIndex];
        if (!nextItem) return;
        event.preventDefault();
        Array.from(
          event.currentTarget.querySelectorAll<HTMLButtonElement>(
            '[data-segmented-value]',
          ),
        )
          .find((button) => button.dataset.segmentedValue === nextItem.value)
          ?.focus();
        onChange(nextItem.value);
      }}
    >
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            data-slot="segmented-item"
            data-segmented-value={item.value}
            data-state={selected ? 'selected' : 'idle'}
            aria-pressed={selected}
            className="fw-segmented__item"
            onClick={() => onChange(item.value)}
          >
            <span className="fw-segmented__label">{item.label}</span>
            {typeof item.count === 'number' ? (
              <span className="fw-segmented__count">{item.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
