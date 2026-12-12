'use client';

import { Mail } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConsentCheck } from '@/components/ui/consent-check';
import { DECISIONS } from '@/config/pending-decisions';
import { useRouter } from '@/i18n/navigation';
import { track } from '@/lib/analytics';
import { isEmail, suggestEmail } from '@/lib/email-suggest';
import { FunnelFrame, Placeholder } from './funnel-frame';
import { StepLayout, StepTitle } from './ui';
import { useFunnelGuard } from './use-funnel-guard';

/** The e-mail step runs only once a lead provider is chosen (decision leadCapture). */
export const LEAD_CAPTURE_ON = DECISIONS.leadCapture.status === 'decided';
export const AFTER_PROCESSING_PATH = LEAD_CAPTURE_ON ? '/email' : '/result';

/**
 * "Where should we send your results?" (sima /email): format check, typo hint,
 * separate unchecked marketing opt-in, always skippable. The address goes only to
 * /api/lead — never to analytics or storage on this device.
 */
export function EmailStep() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const { ok } = useFunnelGuard('scanned');
  const [email, setEmail] = useState('');
  const [marketing, setMarketing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!ok) return;
    if (!LEAD_CAPTURE_ON) router.replace('/result');
    else track('ob_step_viewed', { step: 'email' });
  }, [ok, router]);

  const valid = isEmail(email);
  const suggestion = valid ? suggestEmail(email) : null;

  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    setError(false);
    try {
      const res = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), marketingOptIn: marketing, locale }),
      });
      if (!res.ok) throw new Error(String(res.status));
      track('ob_step_answered', { step: 'email', answer: marketing ? 'opt_in' : 'no_opt_in' });
      router.replace('/result');
    } catch {
      setError(true);
      setBusy(false);
    }
  };

  const skip = () => {
    track('ob_step_skipped', { step: 'email' });
    router.replace('/result');
  };

  return (
    <FunnelFrame back={false}>
      <main className="flex flex-1 flex-col pt-4 animate-step">
        {!ok || !LEAD_CAPTURE_ON ? (
          <Placeholder />
        ) : (
          <StepLayout
            footer={
              <div className="flex flex-col gap-1">
                <Button disabled={!valid} loading={busy} onClick={submit}>
                  {t('webEmailCta')}
                </Button>
                <Button variant="ghost" onClick={skip}>
                  {t('webEmailSkip')}
                </Button>
              </div>
            }
          >
            <StepTitle sub={t('webEmailSub')}>{t('webEmailTitle')}</StepTitle>
            <label htmlFor="lead-email" className="sr-only">
              {t('webEmailLabel')}
            </label>
            <div className="flex items-center gap-2.5 rounded-[16px] border-[1.5px] border-ink-ob/10 bg-surface px-4 focus-within:border-primary">
              <Mail className="size-5 text-ink-sub" aria-hidden />
              <input
                id="lead-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="off"
                spellCheck={false}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void submit()}
                placeholder={t('webEmailPlaceholder')}
                className="min-h-[54px] flex-1 bg-transparent text-[16px] outline-none"
              />
            </div>
            {suggestion && (
              <button type="button" onClick={() => setEmail(suggestion)} className="mt-2 text-[13.5px] font-semibold text-primary-strong underline">
                {t('webEmailDidYouMean', { email: suggestion })}
              </button>
            )}
            {error && (
              <p role="alert" className="mt-2 text-[13px] font-semibold text-danger">
                {t('webEmailFailed')}
              </p>
            )}
            <div className="mt-4">
              <ConsentCheck id="lead-marketing" checked={marketing} onChange={setMarketing} label={t('webEmailMarketing')} />
            </div>
          </StepLayout>
        )}
      </main>
    </FunnelFrame>
  );
}
