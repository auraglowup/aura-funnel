'use client';

import { Download } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Wordmark } from '@/components/brand/wordmark';
import { PaywallHost } from '@/features/paywall/paywall-host';
import { Link } from '@/i18n/navigation';
import { LEGAL_URLS } from '@/config/app';
import { useConsent } from '@/lib/consent/store';

/**
 * Web funnel chrome for the few product screens that live on the web
 * (Face Harmony, procedure previews). No tab bar: everything else is in the
 * mobile app, so the header always points there.
 */
export function FunnelShell({ children }: { children: ReactNode }) {
  return (
    <PaywallHost>
      <div className="flex min-h-dvh flex-col bg-bg text-ink">
        <FunnelHeader />
        <div className="flex-1">{children}</div>
        <FunnelFooter />
      </div>
    </PaywallHost>
  );
}

export function FunnelHeader() {
  const t = useTranslations();
  return (
    <header className="sticky top-0 z-30 border-b border-ink/5 bg-bg/85 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-page-x">
        <Link href="/app" aria-label={t('webStudio')}>
          <Wordmark size={22} />
        </Link>
        <Link
          href="/get-the-app"
          className="flex min-h-10 items-center gap-1.5 rounded-pill bg-ink px-4 text-[13.5px] font-bold text-white hover:brightness-110"
        >
          <Download className="size-4" aria-hidden />
          {t('webGetApp')}
        </Link>
      </div>
    </header>
  );
}

export function FunnelFooter() {
  const t = useTranslations();
  const link = 'min-h-10 inline-flex items-center hover:text-ink';
  return (
    <footer className="border-t border-ink/5 pb-[env(safe-area-inset-bottom)]">
      <nav
        aria-label={t('webAccountData')}
        className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-5 px-page-x py-3 text-[12.5px] font-semibold text-ink-sub"
      >
        <a href={LEGAL_URLS.privacy} target="_blank" rel="noopener noreferrer" className={link}>
          {t('privacyPolicy')}
        </a>
        <a href={LEGAL_URLS.terms} target="_blank" rel="noopener noreferrer" className={link}>
          {t('termsOfService')}
        </a>
        <button type="button" onClick={() => useConsent.getState().openPrefs()} className={link}>
          {t('webCookiePrefsTitle')}
        </button>
        <Link href="/account" className={link}>
          {t('webAccountTitle')}
        </Link>
      </nav>
    </footer>
  );
}
