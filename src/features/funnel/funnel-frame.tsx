'use client';

import { ChevronLeft } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Wordmark } from '@/components/brand/wordmark';
import { ProgressBar } from '@/components/ui/progress-bar';
import type { Locale } from '@/config/app';
import { usePathname, useRouter } from '@/i18n/navigation';
import { useSettings } from '@/lib/stores/settings';

/**
 * Chrome for every funnel screen (sima pattern): back on the left, wordmark in the
 * middle, progress under the header, one column on phones, centred column on desktop.
 */
export function FunnelFrame({
  children,
  back = true,
  progress,
  right,
  wide = false,
}: {
  children: ReactNode;
  back?: boolean;
  progress?: { index: number; total: number } | null;
  right?: ReactNode;
  wide?: boolean;
}) {
  const t = useTranslations();
  const router = useRouter();
  const width = wide ? 'max-w-5xl' : 'max-w-[600px]';
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink-ob md:bg-[radial-gradient(ellipse_70%_55%_at_50%_0%,var(--tint),transparent)]">
      <header className="sticky top-0 z-20 bg-canvas/85 pt-[env(safe-area-inset-top)] backdrop-blur md:bg-transparent md:backdrop-blur-none">
        <div className={`mx-auto grid h-14 w-full grid-cols-[1fr_auto_1fr] items-center px-3 ${width}`}>
          <div>
            {back && (
              <button
                type="button"
                onClick={() => router.back()}
                aria-label={t('webBack')}
                className="flex size-11 items-center justify-center rounded-full text-ink-ob/70 hover:bg-ink-ob/5 hover:text-ink-ob"
              >
                <ChevronLeft className="size-6" aria-hidden />
              </button>
            )}
          </div>
          <Wordmark size={20} />
          <div className="flex justify-end">{right}</div>
        </div>
        {progress && (
          <ProgressBar
            index={progress.index}
            total={progress.total}
            label={t('webQuizStep', { current: progress.index, total: progress.total })}
          />
        )}
      </header>
      <div className={`mx-auto flex w-full flex-1 flex-col ${width} ${wide ? '' : 'md:pt-8'}`}>{children}</div>
    </div>
  );
}

/** EN / TR switch on the landing (the choice is remembered like mobile). */
export function LanguageToggle() {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const setLocale = useSettings((s) => s.setLocale);
  return (
    <div role="radiogroup" aria-label="Language" className="flex rounded-pill bg-surface p-0.5 shadow-soft">
      {(['en', 'tr'] as const).map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={locale === l}
          aria-label={l === 'en' ? 'English' : 'Türkçe'}
          onClick={() => {
            setLocale(l);
            if (l !== locale) router.replace(pathname, { locale: l });
          }}
          className={`min-h-9 min-w-10 rounded-pill px-2.5 text-[12.5px] font-extrabold uppercase transition-colors ${
            locale === l ? 'bg-ink text-white' : 'text-ink-ob/55 hover:text-ink-ob'
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

/** Held while stores hydrate / a guard redirects. */
export function Placeholder() {
  return <div className="flex-1" aria-busy="true" />;
}
