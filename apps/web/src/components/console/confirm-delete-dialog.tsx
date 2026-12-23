import { useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Button } from '@/components/ui/button';
import { overlayScopeClass } from '@/lib/overlay-scope';
import { ErrorBanner } from './error-banner';

type ConfirmInput = {
  label: string;
  placeholder?: string;
  expected: string;
  hint?: string;
};

/** C10 通用确认弹窗：危险确认 / 带输入确认；焦点落安全项，提交中禁用两个按钮。 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  busy,
  error,
  onConfirm,
  confirmLabel = '确认',
  busyLabel = '正在处理…',
  tone = 'primary',
  requireInput,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  busy: boolean;
  error: string;
  onConfirm: () => Promise<void>;
  confirmLabel?: string;
  busyLabel?: string;
  tone?: 'primary' | 'danger';
  requireInput?: ConfirmInput;
}) {
  const cancel = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [typed, setTyped] = useState('');
  const matched = !requireInput || typed.trim() === requireInput.expected;
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        if (!next) setTyped('');
        onOpenChange(next);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay
          data-radix-dialog-overlay=""
          className="fixed inset-0 z-50 bg-overlay data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:duration-100 data-[state=open]:duration-100"
        />
        <Dialog.Content
          role="alertdialog"
          data-radix-dialog-content=""
          className={`fw-confirm fixed top-1/2 left-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 space-y-4 rounded-lg border bg-background p-6 shadow-lg ${overlayScopeClass() ?? ''}`}
          data-slot="confirm-delete-content"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            // 记住是谁打开的：§7.2 规则 3 要求关闭后焦点回到触发它的那个元素。
            opener.current =
              document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
            cancel.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus({ preventScroll: true });
          }}
          onPointerDownOutside={(event) => event.preventDefault()}
        >
          <Dialog.Title className="text-balance text-lg font-semibold">
            {title}
          </Dialog.Title>
          <Dialog.Description className="text-pretty text-sm text-muted-foreground">
            {description}
          </Dialog.Description>
          {requireInput ? (
            <label className="fw-confirm__input">
              <span>{requireInput.label}</span>
              <input
                className="fw-input"
                value={typed}
                placeholder={requireInput.placeholder}
                disabled={busy}
                onChange={(event) => setTyped(event.target.value)}
              />
              {requireInput.hint ? (
                <span className="text-xs text-muted-foreground">
                  {requireInput.hint}
                </span>
              ) : null}
            </label>
          ) : null}
          <ErrorBanner message={error} />
          <div className="flex justify-end gap-2">
            <Dialog.Close asChild>
              <Button ref={cancel} variant="outline" disabled={busy}>
                取消
              </Button>
            </Dialog.Close>
            <Button
              variant={tone === 'danger' ? 'destructive' : 'default'}
              disabled={busy || !matched}
              aria-busy={busy}
              onClick={() => void onConfirm()}
            >
              {busy ? busyLabel : confirmLabel}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function ConfirmDeleteDialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  busy: boolean;
  error: string;
  onConfirm: () => Promise<void>;
}) {
  return (
    <ConfirmDialog
      {...props}
      tone="danger"
      confirmLabel="确认删除"
      busyLabel="正在删除…"
    />
  );
}
