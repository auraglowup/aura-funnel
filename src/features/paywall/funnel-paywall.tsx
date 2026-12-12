'use client';

import { Check, ChevronDown, Columns2, Infinity as InfinityIcon, Lock, RefreshCw, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Wordmark } from '@/components/brand/wordmark';
import { Button } from '@/components/ui/button';
import { LEGAL_URLS } from '@/config/app';
import { pendingDecisions } from '@/config/pending-decisions';
import { useSelfieUrl } from '@/features/funnel/use-selfie-url';
import { Link } from '@/i18n/navigation';
import { BILLED_KEY, formatPrice, PER_KEY, PLAN_LABEL_KEY } from './plans';
import { useCheckout } from './use-checkout';

/** Only what Pro really unlocks on the web. */
const FEATURES = [
  { icon: Sparkles, key: 'webPwFeatPreview' },
  { icon: InfinityIcon, key: 'pwFeat4' },
  { icon: Columns2, key: 'webPwFeatCompare' },
  { icon: SlidersHorizontal, key: 'webPwFeatIntensity' },
];

const FAQ = [
  ['webPwFaqChargeQ', 'webPwFaqChargeA'],
  ['webPwFaqCancelQ', 'webPwFaqCancelA'],
  ['webPwFaqMedicalQ', 'webPwFaqMedicalA'],
  ['webPwFaqFreeQ', 'webPwFaqFreeA'],
] as const;

/**
 * Hard paywall page in front of the procedure preview (decision previewRequiresPro,
 * sima /paywall layout): their own photo locked, plans, renewal terms next to the
 * CTA, what's included, FAQ, sticky CTA on phones. No close control — browser Back
 * returns to the preview screen. No countdowns, ratings or reviews until they are
 * real (legal).
 */
export function FunnelPaywall({ returnTo }: { returnTo?: string }) {
  const t = useTranslations();
  const { plans, plan, planId, setPlanId, state, checkout, locale } = useCheckout('preview', returnTo);
  const photoUrl = useSelfieUrl();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const pending = pendingDecisions().filter((d) => d.key === 'webPricingPlans' || d.key === 'billingProvider');
  const disabled = !plan || state === 'unavailable';

  const cta = (
    <Button disabled={disabled} loading={state === 'loading'} onClick={checkout}>
      {state === 'loading' ? t('pwProcessing') : t('webPwPageCta')}
    </Button>
  );

  return (
    <div className="min-h-dvh bg-canvas text-ink-ob md:bg-[radial-gradient(ellipse_70%_55%_at_50%_0%,var(--tint),transparent)]">
      <header className="mx-auto flex h-14 max-w-[600px] items-center justify-between px-4 pt-[env(safe-area-inset-top)]">
        <Wordmark size={20} />
        <Link
          href={{ pathname: '/login', query: { intent: 'restore' } }}
          className="min-h-11 content-center text-[13px] font-semibold text-primary-strong"
        >
          {t('webPwAlreadySubscribed')}
        </Link>
      </header>

      <main className="mx-auto max-w-[600px] px-5 pb-40 md:pb-16">
        {/* Their own photo, locked */}
        <div className="relative mx-auto mt-2 aspect-[4/3] w-full overflow-hidden rounded-[28px] bg-ink shadow-card">
          {photoUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- local blob
            <img src={photoUrl} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-2xl" />
          )}
          <div className="relative flex h-full flex-col items-center justify-center px-6 text-center text-white">
            <span className="flex size-14 items-center justify-center rounded-full bg-white/20 backdrop-blur">
              <Lock className="size-6" aria-hidden />
            </span>
            <p className="mt-3 text-[13px] font-extrabold tracking-wider uppercase">{t('webPwPageLocked')}</p>
          </div>
        </div>

        <h1 className="mt-6 text-center text-[27px] leading-[1.12] font-black tracking-[-0.7px] md:text-[34px]">{t('webPwPreviewTitle')}</h1>
        <p className="mx-auto mt-2 max-w-md text-center text-[15px] leading-snug text-ink-ob-sub">{t('webPwPreviewSub')}</p>

        {/* Plans */}
        {plans.length > 0 ? (
          <div className="mt-6 flex flex-col gap-2.5" role="radiogroup" aria-label={t('pwTitle')}>
            {plans.map((p) => {
              const active = p.id === planId;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setPlanId(p.id)}
                  className={`flex items-center gap-3 rounded-[18px] border-2 bg-surface px-4 py-4 text-left transition-colors ${
                    active ? 'border-primary shadow-soft' : 'border-ink-ob/[0.08]'
                  }`}
                >
                  <span
                    aria-hidden
                    className={`flex size-[22px] shrink-0 items-center justify-center rounded-full border-[1.6px] ${active ? 'border-primary bg-primary text-white' : 'border-ink/25'}`}
                  >
                    {active && <Check className="size-3.5" strokeWidth={3} />}
                  </span>
                  <span className="flex-1">
                    <span className="block text-[15.5px] font-extrabold">{t(PLAN_LABEL_KEY[p.period])}</span>
                    {p.trialDays ? <span className="text-[12.5px] font-semibold text-primary-strong">{t('webPwTrial', { days: p.trialDays })}</span> : null}
                  </span>
                  <span className="text-right text-[16px] font-black">
                    {formatPrice(p.amountMinor, p.currency, locale)}
                    <span className="block text-[12px] font-medium text-ink-sub">{t(PER_KEY[p.period])}</span>
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <p role="status" className="mt-6 rounded-sm border border-dashed border-ink/15 bg-surface p-4 text-center text-[13.5px] font-semibold text-ink-sub">
            {t('webPwCheckoutUnavailableHard')}
          </p>
        )}

        {/* Renewal terms right by the CTA */}
        <div className="mt-4 rounded-sm bg-surface p-4 text-[12.5px] leading-normal text-ink-sub shadow-soft">
          <p className="mb-1 flex items-center gap-1.5 font-bold text-ink">
            <RefreshCw className="size-3.5" aria-hidden />
            {t('pwAutoRenewTitle')}
          </p>
          {plan && <p className="font-semibold text-ink">{t(BILLED_KEY[plan.period], { price: formatPrice(plan.amountMinor, plan.currency, locale) })}</p>}
          <p className="mt-1">{t('webPwAutoRenewBody')}</p>
        </div>

        <div className="mt-5 hidden md:block">{cta}</div>
        {state === 'failed' && (
          <p role="alert" className="mt-3 text-center text-[13px] font-semibold text-danger">
            {t('pwPurchaseFailed')}
          </p>
        )}
        {state === 'unavailable' && (
          <p role="status" className="mt-3 text-center text-[13px] font-semibold text-ink-sub">
            {t('webPwCheckoutUnavailableHard')}
          </p>
        )}

        {/* What's included */}
        <section className="mt-9">
          <h2 className="text-[19px] font-black tracking-[-0.3px]">{t('webPwIncluded')}</h2>
          <ul className="mt-3 flex flex-col gap-2.5">
            {FEATURES.map(({ icon: Icon, key }) => (
              <li key={key} className="flex items-center gap-3.5 rounded-sm bg-surface p-3.5 shadow-soft">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xs bg-gradient-brand text-white">
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                <span className="text-[14.5px] font-bold">{t(key)}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* FAQ */}
        <section className="mt-9">
          <h2 className="text-[19px] font-black tracking-[-0.3px]">{t('webPwFaqTitle')}</h2>
          <div className="mt-3 divide-y divide-border rounded-md bg-surface shadow-soft">
            {FAQ.map(([q, a], i) => {
              const open = openFaq === i;
              return (
                <div key={q}>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`faq-${i}`}
                    onClick={() => setOpenFaq(open ? null : i)}
                    className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-[14.5px] font-bold"
                  >
                    {t(q)}
                    <ChevronDown className={`size-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
                  </button>
                  {open && (
                    <p id={`faq-${i}`} className="px-4 pb-4 text-[13.5px] leading-relaxed text-ink-sub">
                      {t(a)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <div className="mt-8 hidden md:block">{cta}</div>
        <p className="mt-5 text-center text-[11.5px] leading-snug text-ink-sub">
          {t('pwLegalPre')}
          <a href={LEGAL_URLS.terms} target="_blank" rel="noopener" className="text-primary-strong underline">
            {t('pwTerms')}
          </a>
          {t('pwLegalAnd')}
          <a href={LEGAL_URLS.privacy} target="_blank" rel="noopener" className="text-primary-strong underline">
            {t('pwPrivacy')}
          </a>
          {t('pwLegalPost')}
        </p>
        {process.env.NODE_ENV !== 'production' && pending.length > 0 && (
          <p className="mt-3 rounded-xs border border-dashed border-warning bg-warning-tint p-2 text-center text-[11px] text-ink">{t('webPwDevPending')}</p>
        )}
      </main>

      {/* Sticky CTA (phones) */}
      <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-canvas via-canvas to-canvas/0 px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:hidden">
        <div className="mx-auto max-w-[600px]">
          {cta}
          {plan && (
            <p className="mt-2 text-center text-[11.5px] font-semibold text-ink-sub">
              {t(BILLED_KEY[plan.period], { price: formatPrice(plan.amountMinor, plan.currency, locale) })}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
