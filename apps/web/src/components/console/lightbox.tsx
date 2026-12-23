import { useEffect, useState, type RefObject } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { overlayScopeClass } from '@/lib/overlay-scope';

export type LightboxPhoto = {
  id: string;
  url: string;
  alt: string;
  uploadedByName?: string | null;
  index: number;
  total: number;
};

/** 照片放大浮层（D-21）：Radix Dialog；关闭后把焦点交回触发它的缩略图。
    原始尺寸为切换态，打开后图片按原始像素显示、舞台可滚动。 */
export function Lightbox({
  open,
  onOpenChange,
  photos,
  activeId,
  onActiveChange,
  returnFocusRef,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  photos: LightboxPhoto[];
  activeId: string;
  onActiveChange: (id: string) => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
}) {
  const [naturalSize, setNaturalSize] = useState(false);
  const found = photos.findIndex((photo) => photo.id === activeId);
  const activeIndex = found >= 0 ? found : 0;
  const active = photos[activeIndex];
  const hasPrev = activeIndex > 0;
  const hasNext = activeIndex < photos.length - 1;

  useEffect(() => {
    setNaturalSize(false);
  }, [activeId, open]);

  const step = (offset: number) => {
    const next = photos[activeIndex + offset];
    if (next) onActiveChange(next.id);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay
          data-radix-dialog-overlay=""
          className="fw-lightbox__overlay"
        />
        <Dialog.Content
          data-slot="lightbox"
          data-natural={naturalSize ? 'true' : 'false'}
          className={`fw-lightbox ${overlayScopeClass() ?? ''}`}
          onCloseAutoFocus={(event) => {
            const trigger = returnFocusRef?.current;
            if (!trigger) return;
            event.preventDefault();
            trigger.focus({ preventScroll: true });
          }}
        >
          <Dialog.Title className="sr-only">照片放大</Dialog.Title>
          <Dialog.Description className="fw-lightbox__meta">
            <span className="fw-lightbox__uploader">
              {active?.uploadedByName ?? '系统'}
            </span>
            <span className="fw-lightbox__count">
              第 {active?.index ?? 0} / {active?.total ?? photos.length} 张
            </span>
          </Dialog.Description>
          <div className="fw-lightbox__stage">
            {active ? (
              <img
                className="fw-lightbox__image"
                src={active.url}
                alt={active.alt}
              />
            ) : null}
          </div>
          <div className="fw-lightbox__actions">
            <Button
              variant="outline"
              size="sm"
              disabled={!hasPrev}
              onClick={() => step(-1)}
            >
              <ChevronLeft aria-hidden="true" />
              上一张
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!hasNext}
              onClick={() => step(1)}
            >
              下一张
              <ChevronRight aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="fw-lightbox__natural"
              aria-pressed={naturalSize}
              onClick={() => setNaturalSize((prev) => !prev)}
            >
              <Maximize2 aria-hidden="true" />
              原始尺寸
            </Button>
            <Dialog.Close asChild>
              <Button variant="outline" size="sm">
                <X aria-hidden="true" />
                关闭
              </Button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
