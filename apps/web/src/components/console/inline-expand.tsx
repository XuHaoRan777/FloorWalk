import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { cn } from '@/lib/utils';

/** 行内展开区（C40）：展开时焦点进入区域内第一个可聚焦元素（input → textarea → button）；
    收起（取消按钮或 Esc 都走 open=false）时焦点回 triggerRef，Esc 同时调用 onCancel。 */
export function InlineExpand({
  open,
  label,
  children,
  onCancel,
  className,
  triggerRef,
}: {
  open: boolean;
  label: string;
  children: ReactNode;
  onCancel: () => void;
  className?: string;
  triggerRef?: RefObject<HTMLElement | null>;
}) {
  const regionRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(open);

  useEffect(() => {
    if (open) {
      const region = regionRef.current;
      const target =
        region?.querySelector<HTMLElement>(
          'input:not([disabled]):not([type="hidden"])',
        ) ??
        region?.querySelector<HTMLElement>('textarea:not([disabled])') ??
        region?.querySelector<HTMLElement>('button:not([disabled])');
      target?.focus({ preventScroll: true });
    } else if (wasOpen.current) {
      triggerRef?.current?.focus({ preventScroll: true });
    }
    wasOpen.current = open;
  }, [open, triggerRef]);

  return (
    <div
      ref={regionRef}
      role="group"
      aria-label={label}
      aria-hidden={open ? undefined : true}
      inert={!open}
      data-slot="inline-expand"
      data-open={open ? 'true' : 'false'}
      className={cn('fw-inline-expand', className)}
      onKeyDown={(event) => {
        if (!open || event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        onCancel();
      }}
    >
      <div className="fw-inline-expand__inner">
        <div className="fw-inline-expand__body">{children}</div>
      </div>
    </div>
  );
}
