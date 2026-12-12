'use client';

import { Cookie } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { setConsentLookup } from '@/lib/analytics';
import { ALLOW_ALL, DENY_ALL } from '@/lib/consent/consent';
import { currentConsent, useConsent } from '@/lib/consent/store';
import { LEGAL_URLS } from '@/config/app';

/**
 * Cookie banner + preferences (§14.6). Shown until the user decides; "Reject"
 * is as prominent as "Accept". Analytics/marketing sinks stay off until then.
 */
export function CookieConsent() {
  const t = useTranslations();
  const { ready, record, prefsOpen, load, decide, openPrefs, closePrefs } = useConsent();

  useEffect(() => {
    setConsentLookup(currentConsent);
    load();
  }, [load]);

  return (
    <>
      {ready && !record && !prefsOpen && (
        <section
          role="region"
          aria-label={t('webCookieTitle')}
          className="fixed inset-x-0 bottom-0 z-[55] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] animate-slide-up md:right-auto md:bottom-4 md:left-4 md:max-w-md md:px-0 md:pb-0"
        >
          <div className="rounded-md border border-ink/5 bg-surface p-4 shadow-card">
            <h2 className="flex items-center gap-2 text-[15px] font-extrabold">
              <Cookie className="size-4 text-primary-strong" aria-hidden />
              {t('webCookieTitle')}
            </h2>
            <p className="mt-1.5 text-[13px] leading-snug text-ink-sub">
              {t('webCookieBody')}{' '}
              <a href={LEGAL_URLS.privacy} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary-strong underline">
                {t('privacyPolicy')}
              </a>
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => decide(DENY_ALL)}
                className="min-h-11 rounded-button border border-ink/15 bg-surface px-3 text-[13.5px] font-bold"
              >
                {t('webCookieRejectAll')}
              </button>
              <button type="button" onClick={() => decide(ALLOW_ALL)} className="min-h-11 rounded-button bg-ink px-3 text-[13.5px] font-bold text-white">
                {t('webCookieAcceptAll')}
              </button>
            </div>
            <button type="button" onClick={openPrefs} className="mt-1 min-h-10 w-full text-[13px] font-semibold text-ink-sub underline">
              {t('webCookieCustomize')}
            </button>
          </div>
        </section>
      )}
      {prefsOpen && <ConsentPreferences onClose={closePrefs} onSave={decide} initial={record ?? DENY_ALL} />}
    </>
  );
}

function ConsentPreferences({
  initial,
  onClose,
  onSave,
}: {
  initial: { analytics: boolean; marketing: boolean };
  onClose: () => void;
  onSave: (c: { analytics: boolean; marketing: boolean }) => void;
}) {
  const t = useTranslations();
  const [analytics, setAnalytics] = useState(initial.analytics);
  const [marketing, setMarketing] = useState(initial.marketing);
  return (
    <Sheet
      title={t('webCookiePrefsTitle')}
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-2">
          <Button onClick={() => onSave({ analytics, marketing })}>{t('webCookieSave')}</Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => onSave(DENY_ALL)}>
              {t('webCookieRejectAll')}
            </Button>
            <Button variant="outline" onClick={() => onSave(ALLOW_ALL)}>
              {t('webCookieAcceptAll')}
            </Button>
          </div>
        </div>
      }
    >
      <ul className="flex flex-col gap-2.5 pb-2">
        <Row title={t('webCookieNecessary')} body={t('webCookieNecessaryBody')} checked disabled hint={t('webCookieAlwaysOn')} />
        <Row title={t('webCookieAnalytics')} body={t('webCookieAnalyticsBody')} checked={analytics} onChange={setAnalytics} />
        <Row title={t('webCookieMarketing')} body={t('webCookieMarketingBody')} checked={marketing} onChange={setMarketing} />
      </ul>
    </Sheet>
  );
}

function Row({
  title,
  body,
  checked,
  disabled,
  hint,
  onChange,
}: {
  title: string;
  body: string;
  checked: boolean;
  disabled?: boolean;
  hint?: string;
  onChange?: (v: boolean) => void;
}) {
  return (
    <li className="flex items-start gap-3 rounded-sm bg-bg p-3.5">
      <div className="min-w-0 flex-1">
        <p className="text-[14.5px] font-bold">{title}</p>
        <p className="mt-0.5 text-caption">{body}</p>
        {hint && <p className="mt-1 text-[12px] font-bold text-success">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-pill transition-colors disabled:opacity-60 ${checked ? 'bg-primary-strong' : 'bg-ink/20'}`}
      >
        <span className={`absolute top-0.5 size-6 rounded-full bg-white shadow transition-[left] ${checked ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </li>
  );
}
