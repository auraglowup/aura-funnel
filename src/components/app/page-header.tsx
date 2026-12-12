'use client';

import { ChevronLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { useRouter } from '@/i18n/navigation';

/** Back button: history back when possible, else a sensible parent route. */
export function BackButton({ fallback = '/app', disabled }: { fallback?: string; disabled?: boolean }) {
  const t = useTranslations();
  const router = useRouter();
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={t('webBack')}
      onClick={() => (window.history.length > 1 ? router.back() : router.replace(fallback))}
      className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-tint disabled:opacity-40"
    >
      <ChevronLeft className="size-6" aria-hidden />
    </button>
  );
}

export function FlowHeader({
  title,
  fallback,
  backDisabled,
  right,
}: {
  title?: ReactNode;
  fallback?: string;
  backDisabled?: boolean;
  right?: ReactNode;
}) {
  // Sits under the funnel header (h-14 + safe area).
  return (
    <header className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-2xl items-center gap-2 px-page-x">
        <BackButton fallback={fallback} disabled={backDisabled} />
        {title && <h1 className="min-w-0 flex-1 truncate text-[17px] font-extrabold">{title}</h1>}
        {right && <div className="ml-auto">{right}</div>}
      </div>
    </header>
  );
}

/** Centered message card used for empty / error / not-found states. */
export function StateCard({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-md bg-surface px-6 py-10 text-center shadow-soft">
      {icon && (
        <span className="mb-4 flex size-14 items-center justify-center rounded-full bg-tint text-primary-strong">
          {icon}
        </span>
      )}
      <p className="text-card-title">{title}</p>
      {body && <p className="mt-1.5 max-w-xs text-body">{body}</p>}
      {action && <div className="mt-5 w-full max-w-xs">{action}</div>}
    </div>
  );
}
