'use client';

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button } from './button';

/**
 * Bottom sheet on mobile, centered dialog from md (mobile `showModalBottomSheet`).
 * Escape / backdrop close, body scroll lock, Tab kept inside, focus restored on close.
 */
export function Sheet({
  title,
  onClose,
  children,
  footer,
  hideTitle = false,
  role = 'dialog',
  size = 'md',
  bodyClassName = 'px-page-x',
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  hideTitle?: boolean;
  role?: 'dialog' | 'alertdialog';
  size?: 'md' | 'lg';
  bodyClassName?: string;
}) {
  const t = useTranslations();
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const first = panel.current?.querySelector<HTMLElement>('[autofocus], [data-autofocus]') ?? panel.current;
    first?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close.current();
      } else if (e.key === 'Tab' && panel.current) {
        const items = [
          ...panel.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
          ),
        ];
        if (items.length === 0) return;
        const [a, z] = [items[0], items[items.length - 1]];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          z.focus();
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 animate-step md:items-center md:p-6" onClick={onClose}>
      <div
        ref={panel}
        role={role}
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-lg bg-surface outline-none animate-slide-up md:rounded-lg ${
          size === 'lg' ? 'max-w-xl' : 'max-w-md'
        }`}
      >
        <div className="relative flex shrink-0 items-center justify-center pt-2.5 pb-1 md:hidden" aria-hidden>
          <span className="h-1 w-10 rounded-pill bg-ink/15" />
        </div>
        <div className={`flex shrink-0 items-start gap-3 px-page-x pt-2 pb-3 ${hideTitle ? 'sr-only' : ''}`}>
          <h2 id={id} className="flex-1 text-[19px] leading-tight font-black tracking-[-0.3px]">
            {title}
          </h2>
          {!hideTitle && (
            <button
              type="button"
              onClick={onClose}
              aria-label={t('webWkClose')}
              className="-mt-1 -mr-2 flex size-10 shrink-0 items-center justify-center rounded-full text-ink/55 hover:bg-tint"
            >
              <X className="size-5" aria-hidden />
            </button>
          )}
        </div>
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${bodyClassName}`}>{children}</div>
        {footer && (
          <div className="shrink-0 border-t border-ink/5 px-page-x pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>
        )}
        {!footer && <div className="h-[max(1rem,env(safe-area-inset-bottom))] shrink-0" />}
      </div>
    </div>
  );
}

/** Confirmation dialog (destructive by default). */
export function ConfirmSheet({
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onClose,
  destructive = true,
}: {
  title: string;
  body?: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  destructive?: boolean;
}) {
  return (
    <Sheet title={title} onClose={onClose} role="alertdialog">
      {body && <p className="text-body">{body}</p>}
      <div className="mt-5 flex gap-2.5">
        <Button variant="soft" onClick={onClose} data-autofocus>
          {cancelLabel}
        </Button>
        <Button className={destructive ? '!bg-danger' : ''} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Sheet>
  );
}
