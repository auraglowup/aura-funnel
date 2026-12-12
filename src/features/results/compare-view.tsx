'use client';

import { Eye, ImageOff, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

/** Clamp a pointer x to a 0–1 split of the frame. */
export const splitAt = (clientX: number, left: number, width: number) =>
  width <= 0 ? 0.5 : Math.min(1, Math.max(0, (clientX - left) / width));

function NetImage({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  if (!src) return <div className={`bg-tint ${className}`} />;
  return (
    <>
      {state === 'loading' && <div aria-hidden className={`absolute inset-0 animate-pulse bg-tint ${className}`} />}
      {state === 'error' ? (
        <div className={`flex items-center justify-center bg-tint text-ink-faint ${className}`}>
          <ImageOff className="size-8" aria-hidden />
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from storage
        <img
          src={src}
          alt={alt}
          draggable={false}
          onLoad={() => setState('ok')}
          onError={() => setState('error')}
          className={className}
        />
      )}
    </>
  );
}

function Tag({ children, accent }: { children: React.ReactNode; accent?: boolean }) {
  return (
    <span
      className={`rounded-pill px-3 py-1 text-[12px] font-extrabold backdrop-blur-md ${
        accent ? 'bg-primary/80 text-white' : 'bg-white/55 text-ink'
      }`}
    >
      {children}
    </span>
  );
}

/**
 * Result frame (procedure_result_screen.dart): blurred until tapped, then a draggable
 * before/after split when the original exists. Keyboard: ←/→ move the divider.
 */
export function CompareView({ before, after }: { before: string | null; after: string | null }) {
  const t = useTranslations();
  const frame = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(false);
  const [split, setSplit] = useState(0.5);
  const hasOriginal = !!before;

  const move = (e: PointerEvent) => {
    const r = frame.current?.getBoundingClientRect();
    if (r) setSplit(splitAt(e.clientX, r.left, r.width));
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') setSplit((s) => Math.max(0, s - 0.05));
    else if (e.key === 'ArrowRight') setSplit((s) => Math.min(1, s + 0.05));
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={frame}
      className="relative aspect-[3/4] w-full touch-none overflow-hidden rounded-md bg-tint select-none"
      onPointerDown={(e) => {
        if (!revealed || !hasOriginal) return;
        (e.target as Element).setPointerCapture?.(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => revealed && hasOriginal && e.buttons > 0 && move(e)}
    >
      <NetImage src={after} alt={t('aeAfter')} className="absolute inset-0 h-full w-full object-cover" />
      {hasOriginal && revealed && (
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${(1 - split) * 100}% 0 0)` }}>
          <NetImage src={before} alt={t('aeBefore')} className="absolute inset-0 h-full w-full object-cover" />
        </div>
      )}

      {revealed && hasOriginal && (
        <>
          <span className="absolute top-3 left-3 transition-opacity" style={{ opacity: split > 0.12 ? 1 : 0 }}>
            <Tag>{t('aeBefore')}</Tag>
          </span>
          <span className="absolute top-3 right-3 transition-opacity" style={{ opacity: split < 0.88 ? 1 : 0 }}>
            <Tag accent>{t('aeAfter')}</Tag>
          </span>
          <div className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow" style={{ left: `${split * 100}%` }}>
            <span
              role="slider"
              tabIndex={0}
              aria-label={t('webSliderLabel')}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(split * 100)}
              onKeyDown={onKey}
              className="absolute top-1/2 left-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full bg-white text-[15px] font-black text-primary-strong shadow-card focus-visible:outline-2 focus-visible:outline-primary-strong"
            >
              ⟷
            </span>
          </div>
        </>
      )}
      {revealed && !hasOriginal && (
        <span className="absolute top-3 right-3">
          <Tag accent>{t('aeAfter')}</Tag>
        </span>
      )}
      {revealed && (
        <span className="absolute bottom-3 left-3 flex items-center gap-1 rounded-pill bg-ink/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
          <Sparkles className="size-3" aria-hidden />
          {t('simLabel')}
        </span>
      )}

      {!revealed && (
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/10 text-white backdrop-blur-2xl"
        >
          <span className="flex size-14 items-center justify-center rounded-full bg-white/25">
            <Eye className="size-7" aria-hidden />
          </span>
          <span className="text-[16px] font-extrabold drop-shadow">{t('tapToReveal')}</span>
          {hasOriginal && <span className="text-[12.5px] font-semibold drop-shadow">{t('webResultSlideHint')}</span>}
        </button>
      )}
    </div>
  );
}
