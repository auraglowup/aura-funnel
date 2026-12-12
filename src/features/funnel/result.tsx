'use client';

import { ArrowRight, Lock, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { decidedValue, DECISIONS, maxProceduresPerPreview } from '@/config/pending-decisions';
import { CategorySheet } from '@/features/face-harmony/face-harmony-screen';
import { DimensionCard, NotRecommended, PickCard, QualityCard } from '@/features/face-harmony/result-parts';
import { groupRecommendations, initialPicks, simulateTarget, togglePick } from '@/features/face-harmony/selection';
import { completeOnboarding } from '@/features/onboarding/complete';
import { useRouter } from '@/i18n/navigation';
import { track } from '@/lib/analytics';
import { useOnboarding } from '@/lib/stores/onboarding';
import { FunnelFrame, Placeholder } from './funnel-frame';
import { StepLayout } from './ui';
import { useFunnelGuard } from './use-funnel-guard';
import { useSelfieUrl } from './use-selfie-url';

const PREVIEW_REQUIRES_PRO = decidedValue(DECISIONS.previewRequiresPro) === true;

/**
 * Face Harmony result (free, shown in full) with the next step teased: the
 * procedure preview on the user's own photo, which sits behind the hard paywall
 * (sima /result: something real now, the rest one step away).
 */
export function FunnelResult() {
  const t = useTranslations();
  const router = useRouter();
  const { ok, scan } = useFunnelGuard('scanned');
  const photoUrl = useSelfieUrl();
  const setPicks = useOnboarding((s) => s.setFaceHarmonyPicks);
  const max = maxProceduresPerPreview().value;
  const [picks, setLocalPicks] = useState<string[] | null>(null);
  const [limitHit, setLimitHit] = useState(false);
  const [choose, setChoose] = useState<{ surgical: string[]; nonSurgical: string[] } | null>(null);

  useEffect(() => {
    if (!scan) return;
    setLocalPicks((p) => p ?? initialPicks(scan.result, max));
    track('ob_step_viewed', { step: 'face_harmony_result' });
  }, [scan, max]);

  if (!ok || !scan || picks === null) {
    return (
      <FunnelFrame>
        <Placeholder />
      </FunnelFrame>
    );
  }

  const result = scan.result;
  const { surgical, nonSurgical } = groupRecommendations(result);

  const toggle = (id: string) => {
    const { next, limitHit: hit } = togglePick(picks, id, max);
    setLocalPicks(next);
    setLimitHit(hit);
  };

  /** Store the catalog picks, finish onboarding, go to that category's catalog. */
  const go = (catalogIds: string[]) => {
    setPicks(catalogIds);
    track('ob_step_answered', { step: 'face_harmony', answer: catalogIds.length });
    router.replace(completeOnboarding());
  };
  const finish = () => {
    const target = simulateTarget(picks, max);
    if (target.kind === 'choose') setChoose({ surgical: target.surgical, nonSurgical: target.nonSurgical });
    else go(target.kind === 'single' ? target.ids : []);
  };

  return (
    <FunnelFrame>
      <main className="flex flex-1 flex-col pt-4 animate-step">
        <StepLayout
          footer={
            <Button icon={<ArrowRight className="size-5" />} className="flex-row-reverse" onClick={finish}>
              {picks.length ? t('webResultCta', { count: picks.length }) : t('webFhSeeProcedures')}
            </Button>
          }
        >
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-pill bg-success/12 px-3 py-1 text-xs font-extrabold text-success">
            <Sparkles className="size-3.5" aria-hidden />
            {t('webResultBadge')}
          </div>
          <div className="mb-5 flex items-center gap-3.5">
            {photoUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- local blob
              <img src={photoUrl} alt="" className="size-16 rounded-sm object-cover shadow-soft" />
            )}
            <div>
              <h1 className="text-[22px] leading-tight font-black tracking-[-0.4px] md:text-[28px]">{t('fhObResultTitle')}</h1>
              <p className="mt-1 text-[12.5px] leading-snug text-ink-ob-sub">{t('fhObResultSub')}</p>
            </div>
          </div>

          <QualityCard result={result} />

          <ul className="mt-3 flex flex-col gap-2">
            {result.dimensions.map((d) => (
              <DimensionCard key={d.id} d={d} />
            ))}
          </ul>

          {/* The locked next step: their own preview */}
          <section className="relative mt-6 overflow-hidden rounded-md bg-ink text-white shadow-card">
            {photoUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- local blob
              <img src={photoUrl} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-xl" />
            )}
            <div className="relative flex items-center gap-4 p-5">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white/20 backdrop-blur">
                <Lock className="size-5" aria-hidden />
              </span>
              <div>
                <p className="text-[16px] leading-snug font-black">{t('webResultPreviewTitle')}</p>
                <p className="mt-1 text-[13px] leading-snug text-white/80">
                  {PREVIEW_REQUIRES_PRO ? t('webResultPreviewPro') : t('webResultPreviewFree')}
                </p>
              </div>
            </div>
          </section>

          <h2 className="mt-6 text-[17px] font-black tracking-[-0.2px]">{t('webResultPickTitle')}</h2>
          <p className="mt-0.5 text-[13px] text-ink-ob-sub">{t('webResultPickSub', { max })}</p>
          {limitHit && (
            <p role="status" className="mt-3 text-[13px] font-semibold text-primary-strong">
              {t('fhSelectionLimit', { max })}
            </p>
          )}
          {[['fhNonSurgicalSection', nonSurgical] as const, ['fhSurgicalSection', surgical] as const].map(
            ([label, items]) =>
              items.length > 0 && (
                <section key={label} className="mt-4">
                  <h3 className="mb-2.5 text-[12px] font-extrabold tracking-wider text-ink-sub">{t(label)}</h3>
                  <div className="flex flex-col gap-2">
                    {items.map((item) => (
                      <PickCard
                        key={item.procedureId}
                        item={item}
                        selected={picks.includes(item.procedureId)}
                        onToggle={() => toggle(item.procedureId)}
                      />
                    ))}
                  </div>
                </section>
              ),
          )}
          {surgical.length + nonSurgical.length === 0 && (
            <p className="mt-4 rounded-sm bg-surface p-4 text-[13.5px] text-ink-sub">{t('fhNoRecommendations')}</p>
          )}
          <NotRecommended items={result.not_recommended} />
          {result.disclaimer && <p className="mt-5 text-[11.5px] leading-normal text-ink-faint">{result.disclaimer}</p>}
        </StepLayout>
      </main>
      {choose && (
        <CategorySheet
          surgical={choose.surgical}
          nonSurgical={choose.nonSurgical}
          onPick={(c) => go(c === 'surgical' ? choose.surgical : choose.nonSurgical)}
          onClose={() => setChoose(null)}
        />
      )}
    </FunnelFrame>
  );
}
