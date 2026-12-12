'use client';

import { BarChart3, Infinity as InfinityIcon, RefreshCw, Sparkles, Sun, X } from 'lucide-react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { LEGAL_URLS } from '@/config/app';
import { pendingDecisions } from '@/config/pending-decisions';
import { Link } from '@/i18n/navigation';
import { track } from '@/lib/analytics';
import { BILLED_KEY, formatPrice, PER_KEY, PLAN_LABEL_KEY, type PaywallSource } from './plans';
import { useCheckout } from './use-checkout';

const FEATURES = [
  { icon: InfinityIcon, key: 'pwFeat4' },
  { icon: BarChart3, key: 'pwFeat1' },
  { icon: Sparkles, key: 'pwFeat2' },
  { icon: Sun, key: 'pwFeat3' },
];

/**
 * Web paywall sheet (§8.10): always closable. The hard preview paywall is a full
 * page instead (FunnelPaywall). Checkout lives in useCheckout.
 */
export function Paywall({ source, onClose }: { source: PaywallSource; onClose: () => void }) {
  const t = useTranslations();
  const { plans, plan, planId, setPlanId, state, checkout, locale } = useCheckout(source);
  const pending = pendingDecisions().filter((d) => d.key === 'webPricingPlans' || d.key === 'billingProvider');

  const close = () => {
    track('purchase_cancel', { source });
    onClose();
  };

  return (
    <div className="min-h-dvh bg-bg text-ink animate-slide-up">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-page-x pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <header className="flex h-[52px] items-center justify-between">
          <button
            type="button"
            onClick={close}
            aria-label={t('webClose')}
            className="-ml-2 flex size-11 items-center justify-center rounded-full text-ink/60 hover:bg-tint"
          >
            <X className="size-5" />
          </button>
          <Link
            href={{ pathname: '/login', query: { intent: 'restore' } }}
            className="min-h-11 content-center px-1 text-[13px] font-semibold text-primary-strong"
          >
            {t('webPwAlreadySubscribed')}
          </Link>
        </header>

        <div className="mt-2 flex flex-col items-center text-center">
          <Image src="/assets/aura-plus-icon.webp" alt="" width={72} height={72} priority className="rounded-sm" />
          <h1 className="mt-4 text-page-title">{t('pwTitle')}</h1>
          <p className="mt-2 text-page-subtitle">{t('pwSubtitle')}</p>
        </div>

        <ul className="mt-7 flex flex-col gap-3">
          {FEATURES.map(({ icon: Icon, key }) => (
            <li key={key} className="flex items-center gap-3.5">
              <span className="flex size-9 items-center justify-center rounded-xs bg-tint text-primary-strong">
                <Icon className="size-[18px]" aria-hidden />
              </span>
              <span className="text-[15px] font-semibold">{t(key)}</span>
            </li>
          ))}
        </ul>

        {plans.length > 1 && (
          <div className="mt-7 flex flex-col gap-2.5" role="radiogroup" aria-label={t('pwTitle')}>
            {plans.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={p.id === planId}
                onClick={() => setPlanId(p.id)}
                className={`flex items-center justify-between rounded-sm border-2 bg-surface px-4 py-3.5 text-left ${
                  p.id === planId ? 'border-primary shadow-soft' : 'border-border'
                }`}
              >
                <span>
                  <span className="block text-[15px] font-bold">{t(PLAN_LABEL_KEY[p.period])}</span>
                  {p.trialDays ? (
                    <span className="text-[12.5px] text-primary-strong">{t('webPwTrial', { days: p.trialDays })}</span>
                  ) : null}
                </span>
                <span className="text-[15px] font-bold">
                  {formatPrice(p.amountMinor, p.currency, locale)}
                  <span className="text-[12px] font-medium text-ink-sub">{t(PER_KEY[p.period])}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="mt-6 rounded-sm bg-surface p-4 text-[12.5px] leading-normal text-ink-sub">
          <p className="mb-1 flex items-center gap-1.5 font-bold text-ink">
            <RefreshCw className="size-3.5" aria-hidden />
            {t('pwAutoRenewTitle')}
          </p>
          {plan ? (
            <p className="font-semibold text-ink">
              {t(BILLED_KEY[plan.period], { price: formatPrice(plan.amountMinor, plan.currency, locale) })}
            </p>
          ) : (
            <p className="font-semibold text-ink">{t('webPwPlansUnavailable')}</p>
          )}
          <p className="mt-1">{t('webPwAutoRenewBody')}</p>
        </div>

        <div className="mt-auto pt-6">
          {(state === 'unavailable' || !plan) && (
            <p role="status" className="mb-3 text-center text-[13px] font-semibold text-ink-sub">
              {t('webPwCheckoutUnavailable')}
            </p>
          )}
          {state === 'failed' && (
            <p role="alert" className="mb-3 text-center text-[13px] font-semibold text-danger">
              {t('pwPurchaseFailed')}
            </p>
          )}
          <Button disabled={!plan || state === 'unavailable'} loading={state === 'loading'} onClick={checkout}>
            {state === 'loading' ? t('pwProcessing') : t('pwCTA')}
          </Button>
          <p className="mt-4 text-center text-[11.5px] leading-snug text-ink-sub">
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
            <p className="mt-3 rounded-xs border border-dashed border-warning bg-warning-tint p-2 text-center text-[11px] text-ink">
              {t('webPwDevPending')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
