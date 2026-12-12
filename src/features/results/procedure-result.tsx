'use client';

import { Info, Loader2, SearchX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo } from 'react';
import { FlowHeader, StateCard } from '@/components/app/page-header';
import { buttonClass } from '@/components/ui/button';
import { INTENSITY_KEY, procedureName } from '@/features/procedures/selection';
import { Link } from '@/i18n/navigation';
import { errorMessageKey } from '@/lib/api/errors';
import { proceduresApi } from '@/lib/api/procedures';
import { ApiError } from '@/lib/api/types';
import { AppPromo } from '@/features/funnel/studio';
import { CompareView } from './compare-view';
import { ResultActions } from './result-actions';
import { useResultJob } from './use-result-job';

/** Mandatory, rendered with (never after) the image — §6.3 rule 4, §14.2. */
export function ResultDisclaimer() {
  const t = useTranslations();
  return (
    <p className="flex gap-2.5 rounded-sm border border-warning/40 bg-warning-tint p-3.5 text-[12.5px] leading-normal text-ink">
      <Info className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
      {t('procDisclaimerResult')}
    </p>
  );
}

/** procedure_result_screen.dart (§8.5). */
export function ProcedureResult({ id }: { id: string }) {
  const t = useTranslations();
  const key = useMemo(() => ['procedure', id] as const, [id]);
  const fetcher = useCallback((signal?: AbortSignal) => proceduresApi.preview(id, signal), [id]);
  const q = useResultJob(key, fetcher);
  const p = q.data;

  const category = p?.category === 'surgical' ? 'gtCard1Title' : 'gtCard2Title';
  const intensity = p ? INTENSITY_KEY[p.intensity] : null;

  return (
    <div>
      <FlowHeader title={t('webResultYourSim')} fallback="/app" />
      <main className="mx-auto max-w-xl px-page-x pb-12">
        {q.isPending ? (
          <div className="aspect-[3/4] w-full animate-pulse rounded-md bg-surface" aria-busy="true" aria-label={t('webLoading')} />
        ) : q.isError || !p ? (
          <StateCard
            icon={<SearchX className="size-6" />}
            title={q.error instanceof ApiError && q.error.status === 404 ? t('webResultNotFound') : t('webConnTitle')}
            body={q.error instanceof ApiError && q.error.status === 404 ? undefined : t('historyLoadError')}
            action={
              <Link href="/app" className={buttonClass('soft')}>
                {t('webStudio')}
              </Link>
            }
          />
        ) : p.status !== 'succeeded' ? (
          p.status === 'failed' || p.status === 'blocked' ? (
            <StateCard
              title={t(p.status === 'blocked' ? 'webJobBlocked' : errorMessageKey(p.errorCode))}
              action={
                <Link href="/app" className={buttonClass('soft')}>
                  {t('webStudio')}
                </Link>
              }
            />
          ) : (
            <StateCard icon={<Loader2 className="size-6 animate-spin" />} title={t('webResultProcessing')} />
          )
        ) : (
          <>
            <p className="mb-3 text-[13px] font-semibold text-ink-sub">
              {t(category)}
              {intensity && ` · ${t(intensity.label)}`}
            </p>
            <CompareView before={p.originalUrl} after={p.resultUrl} />
            <div className="mt-4">
              <ResultDisclaimer />
            </div>
            <h2 className="mt-5 mb-2 text-[12px] font-extrabold tracking-wider text-ink-sub">{t('webResultApplied')}</h2>
            <ul className="flex flex-wrap gap-2">
              {p.procedureIds.map((pid) => (
                <li key={pid} className="rounded-pill bg-surface px-3 py-1.5 text-[13px] font-semibold shadow-soft">
                  {procedureName(pid, pid.replaceAll('_', ' '), 'en', t.has, t)}
                </li>
              ))}
              {intensity && (
                <li className="rounded-pill bg-tint px-3 py-1.5 text-[13px] font-bold text-primary-strong">{t(intensity.label)}</li>
              )}
            </ul>
            <div className="mt-6">
              <ResultActions freshUrl={q.freshUrl} filename={`aura-simulation-${id}.jpg`} />
            </div>
            <AppPromo className="mt-8" titleKey="webResultKeepTitle" bodyKey="webResultKeepBody" />
          </>
        )}
      </main>
    </div>
  );
}
