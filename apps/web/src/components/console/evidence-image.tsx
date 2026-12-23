import { useEffect, useState } from 'react';
import { ImageOff, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getEvidenceUrl } from '@/lib/api';

/** C44 照片证据：签名链接加载、加载中与失败重取可见；alt 保持「检查项现场照片」。 */
export function EvidenceImage({
  evidence,
  src,
  onOpen,
  pending = false,
}: {
  evidence: { id: string };
  src?: string;
  onOpen?: (trigger: HTMLButtonElement) => void;
  /** 对照页摆「加载中」用：不发起请求，直接停在加载态（AC-05 页内静态）。 */
  pending?: boolean;
}) {
  const [url, setUrl] = useState(src ?? '');
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (pending) return;
    if (src) {
      setUrl(src);
      setFailed(false);
      return;
    }
    let active = true;
    setFailed(false);
    setUrl('');
    void getEvidenceUrl(evidence.id)
      .then((result) => active && setUrl(result.url))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [evidence.id, src, attempt, pending]);
  if (failed && !pending)
    return (
      <div className="fw-evidence fw-evidence--failed">
        <ImageOff aria-hidden="true" />
        <span className="text-sm">照片加载失败</span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setAttempt((value) => value + 1)}
        >
          重新加载
        </Button>
      </div>
    );
  if (!url)
    return (
      <div className="fw-evidence fw-evidence--loading" role="status">
        <LoaderCircle className="animate-spin" aria-hidden="true" />
        <span className="sr-only">正在加载照片</span>
      </div>
    );
  const image = (
    <img
      src={url}
      alt="检查项现场照片"
      className="aspect-video w-full object-cover"
      onError={() => setFailed(true)}
    />
  );
  return (
    <div className="fw-evidence overflow-hidden rounded-md border">
      {onOpen ? (
        <button
          type="button"
          className="fw-evidence__open"
          aria-label="放大照片"
          onClick={(event) => onOpen(event.currentTarget)}
        >
          {image}
        </button>
      ) : (
        image
      )}
    </div>
  );
}
