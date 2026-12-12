'use client';

import { ChevronRight, Crown, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useOpenPaywall } from '@/features/paywall/paywall-host';
import { decidedValue, DECISIONS } from '@/config/pending-decisions';
import { creditBannerState, type CreditBannerState } from './credit-state';
import { useCredits } from './use-credits';

const PREVIEW_REQUIRES_PRO = decidedValue(DECISIONS.previewRequiresPro) === true;

/** With the hard paywall, credits don't matter for previews: anything but Pro reads "locked". */
type BannerState = CreditBannerState | 'locked';
const bannerState = (s: CreditBannerState): BannerState =>
  PREVIEW_REQUIRES_PRO && (s === 'ready' || s === 'empty') ? 'locked' : s;

/** today_tab.dart _CreditBanner — skeleton until loaded (§13 #11). Empty → tap opens the paywall. */
export function CreditBanner() {
  const t = useTranslations();
  const credits = useCredits();
  const openPaywall = useOpenPaywall();
  const state = bannerState(creditBannerState(credits));

  if (state === 'loading') {
    return <div aria-busy="true" aria-label={t('webLoading')} className="h-[68px] animate-pulse rounded-sm bg-surface/80" />;
  }

  const pro = state === 'pro';
  const title =
    state === 'pro'
      ? t('webCreditProTitle')
      : state === 'locked'
        ? t('webCreditLockedTitle')
        : state === 'empty'
        ? t('webCreditEmptyTitle')
        : t('webCreditReadyTitle', { count: credits.credits ?? 0 });
  const sub =
    state === 'pro'
      ? t('webCreditProSub')
      : state === 'locked'
        ? t('webPreviewProNote')
        : state === 'empty'
          ? t('webCreditEmptySub')
          : t('webCreditReadySub');
  const body = (
    <>
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-xs text-white ${pro ? 'bg-[#8a55a8]' : 'bg-[#e19a43]'}`}
      >
        {pro ? <Crown className="size-5" aria-hidden /> : <Sparkles className="size-5" aria-hidden />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14.5px] font-extrabold">{title}</span>
        <span className="block text-[12.5px] text-ink-sub">{sub}</span>
      </span>
    </>
  );
  const cls = 'flex w-full items-center gap-3 rounded-sm border border-border bg-surface px-3.5 py-3 text-left shadow-soft';

  return state === 'empty' || state === 'locked' ? (
    <button type="button" className={cls} onClick={() => openPaywall(state === 'locked' ? 'studio' : 'credits')}>
      {body}
      <ChevronRight className="size-5 text-ink" aria-hidden />
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** procedure_catalog_screen.dart _ProcedureCreditNotice */
export function CreditNotice() {
  const t = useTranslations();
  const credits = useCredits();
  const state = bannerState(creditBannerState(credits));
  if (state === 'loading') return <div aria-hidden className="h-9 animate-pulse rounded-pill bg-surface/80" />;
  const text =
    state === 'pro'
      ? t('webProcNoticePro')
      : state === 'locked'
        ? t('webPreviewProNote')
        : state === 'ready'
        ? t('webProcNoticeCredit', { count: credits.credits ?? 0 })
        : t('webProcNoticeEmpty');
  return (
    <p
      className={`flex items-center gap-2 rounded-pill px-3.5 py-2 text-[12.5px] font-semibold ${
        state === 'empty' ? 'bg-warning-tint text-ink' : 'bg-tint text-primary-strong'
      }`}
    >
      {state === 'pro' ? <Crown className="size-4" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
      {text}
    </p>
  );
}
