'use client';

import { Camera, Images, RefreshCw, ScanFace, Sparkles, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { FlowHeader } from '@/components/app/page-header';
import { usePhotoPicker } from '@/components/selfie/use-photo-picker';
import { Button } from '@/components/ui/button';
import { ConsentCheck } from '@/components/ui/consent-check';
import { maxProceduresPerPreview } from '@/config/pending-decisions';
import { useRouter } from '@/i18n/navigation';
import { classifyFaceHarmonyError } from '@/lib/api/errors';
import type { ProcedureCategory } from '@/lib/api/types';
import { blobToBase64 } from '@/lib/image/normalize';
import { loadSelfie } from '@/lib/image/selfie-store';
import { useOnboarding } from '@/lib/stores/onboarding';
import { AnalyzingOverlay } from './analyzing-overlay';
import { DimensionCard, NotRecommended, PickCard, QualityCard } from './result-parts';
import { catalogHref, groupRecommendations, initialPicks, simulateTarget, toggleAll, togglePick } from './selection';
import { FH_ERROR_KEY, useFaceHarmony } from './use-face-harmony';

interface Photo {
  blob: Blob;
  base64: string;
  url: string;
}

const TIPS = ['sgTip1', 'sgTip2', 'sgTip3', 'sgTip4'];
const ANALYZE = ['webFhWhatSym', 'webFhWhatProp', 'webFhWhatHarmony'];

/** Face Harmony in the app (face_harmony_screen.dart, §8.4). Free; needs AI consent. */
export function FaceHarmonyScreen() {
  const t = useTranslations();
  const router = useRouter();
  const max = maxProceduresPerPreview().value;
  const selfieKey = useOnboarding((s) => s.selfieBlobKey);

  const [photo, setPhoto] = useState<Photo | null>(null);
  const [consent, setConsent] = useState(false);
  const [picks, setPicks] = useState<string[]>([]);
  const [limitHit, setLimitHit] = useState(false);
  const [sheet, setSheet] = useState<{ surgical: string[]; nonSurgical: string[] } | null>(null);
  const analysis = useFaceHarmony('app');

  const applyPhoto = (blob: Blob, base64: string) => {
    setPhoto((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return { blob, base64, url: URL.createObjectURL(blob) };
    });
    setConsent(false); // a new photo always needs fresh consent
    setPicks([]);
    analysis.reset();
  };
  const picker = usePhotoPicker((img) => applyPhoto(img.blob, img.base64));

  // Offer the onboarding selfie if there is one (consent is still required).
  useEffect(() => {
    if (!selfieKey) return;
    let cancelled = false;
    void loadSelfie(selfieKey).then(async (blob) => {
      if (!blob || cancelled) return;
      const b64 = await blobToBase64(blob);
      if (!cancelled) setPhoto((p) => p ?? { blob, base64: b64, url: URL.createObjectURL(blob) });
    });
    return () => {
      cancelled = true;
    };
  }, [selfieKey]);
  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo]);

  const analyze = () => {
    if (!photo || !consent || analysis.isPending) return;
    analysis.mutate(photo.base64, { onSuccess: (r) => setPicks(initialPicks(r, max)) });
  };

  const apply = ({ next, limitHit: hit }: { next: string[]; limitHit: boolean }) => {
    setPicks(next);
    setLimitHit(hit);
  };

  const goSimulate = (category: ProcedureCategory, ids: string[]) => router.push(catalogHref(category, ids));
  const simulate = () => {
    const target = simulateTarget(picks, max);
    if (target.kind === 'single') goSimulate(target.category, target.ids);
    else if (target.kind === 'choose') setSheet({ surgical: target.surgical, nonSurgical: target.nonSurgical });
  };

  const result = analysis.data;
  const errorKey = analysis.error ? FH_ERROR_KEY[classifyFaceHarmonyError(analysis.error)] : null;

  return (
    <div>
      {picker.ui}
      {analysis.isPending && <AnalyzingOverlay photoUrl={photo?.url ?? null} />}
      <FlowHeader title={t('faceHarmonyTitle')} />

      <main className={`mx-auto max-w-2xl px-page-x pb-10 ${result ? 'pb-36' : ''}`}>
        {!result && (
          <>
            <div className="rounded-md bg-gradient-harmony p-5 text-white shadow-raised">
              <ScanFace className="size-8" aria-hidden />
              <p className="mt-3 text-[22px] leading-tight font-black">{t('webFhHeroSub')}</p>
              <p className="mt-1.5 text-[13px] leading-snug text-white/90">{t('webFhGuidanceNote')}</p>
            </div>

            <div className="mt-5">
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element -- local blob
                <img src={photo.url} alt="" className="aspect-[4/5] max-h-[420px] w-full rounded-md object-cover" />
              ) : (
                <button
                  type="button"
                  onClick={picker.openCamera}
                  disabled={picker.processing}
                  className="flex aspect-[4/5] max-h-[420px] w-full flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-primary/35 bg-surface"
                >
                  <span className="mb-2 flex size-16 items-center justify-center rounded-full bg-gradient-brand text-white shadow-raised">
                    <Camera className="size-7" aria-hidden />
                  </span>
                  <span className="text-[16px] font-bold">
                    {picker.processing ? t('webImgProcessing') : t('fhObTakeSelfie')}
                  </span>
                  <span className="text-[13px] text-ink-sub">{t('fhObPhotoHint')}</span>
                </button>
              )}
            </div>

            {picker.error && (
              <p role="alert" className="mt-3 text-center text-[13px] font-semibold text-danger">
                {t(picker.error)}
              </p>
            )}
            {errorKey && (
              <p role="alert" className="mt-4 rounded-sm bg-surface p-3.5 text-[13.5px] font-semibold text-danger">
                {t(errorKey)}
              </p>
            )}

            {photo ? (
              <>
                <div className="mt-4">
                  <ConsentCheck
                    id="fh-app-consent"
                    checked={consent}
                    onChange={setConsent}
                    disabled={analysis.isPending}
                    label={t('fhConsentText')}
                  />
                </div>
                <div className="mt-3.5 flex gap-2.5">
                  <Button
                    variant="outline"
                    icon={<RefreshCw className="size-4" />}
                    disabled={analysis.isPending || picker.processing}
                    onClick={picker.openCamera}
                  >
                    {t('fhObRetake')}
                  </Button>
                  <Button
                    icon={<Sparkles className="size-4" />}
                    disabled={!consent}
                    loading={analysis.isPending}
                    onClick={analyze}
                  >
                    {errorKey ? t('webFhAgain') : t('webFhStart')}
                  </Button>
                </div>
                <Button variant="ghost" className="mt-1" icon={<Images className="size-4" />} onClick={picker.openUpload}>
                  {t('fhObPickGallery')}
                </Button>
              </>
            ) : (
              <Button variant="ghost" className="mt-2" icon={<Images className="size-4" />} onClick={picker.openUpload}>
                {t('fhObPickGallery')}
              </Button>
            )}

            <section className="mt-6 rounded-md bg-surface p-4 shadow-soft">
              <h2 className="text-[15px] font-extrabold">{t('webFhWhat')}</h2>
              <ul className="mt-3 grid grid-cols-3 gap-2">
                {ANALYZE.map((k) => (
                  <li key={k} className="rounded-xs bg-tint px-2 py-3 text-center text-[12.5px] font-bold text-primary-strong">
                    {t(k)}
                  </li>
                ))}
              </ul>
              <ul className="mt-4 flex flex-col gap-2 text-[13px] text-ink-sub">
                {TIPS.map((k) => (
                  <li key={k} className="flex items-center gap-2">
                    <span aria-hidden className="size-1.5 rounded-full bg-primary" />
                    {t(k)}
                  </li>
                ))}
              </ul>
            </section>
            <p className="mt-4 text-center text-[12.5px] font-semibold text-ink-sub">{t('webFhFree')}</p>
          </>
        )}

        {result && photo && <ResultView result={result} photoUrl={photo.url} picks={picks} max={max} limitHit={limitHit} onPicks={apply} onRetake={() => { analysis.reset(); setPicks([]); setConsent(false); }} />}
      </main>

      {result && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 px-page-x pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
          <div className="mx-auto max-w-2xl">
            <Button disabled={picks.length === 0} onClick={simulate}>
              {picks.length ? t('webFhCtaCount', { count: picks.length }) : t('webFhCtaEmpty')}
            </Button>
          </div>
        </div>
      )}

      {sheet && (
        <CategorySheet
          surgical={sheet.surgical}
          nonSurgical={sheet.nonSurgical}
          onClose={() => setSheet(null)}
          onPick={(c) => goSimulate(c, c === 'surgical' ? sheet.surgical : sheet.nonSurgical)}
        />
      )}
    </div>
  );
}

function ResultView({
  result,
  photoUrl,
  picks,
  max,
  limitHit,
  onPicks,
  onRetake,
}: {
  result: NonNullable<ReturnType<typeof useFaceHarmony>['data']>;
  photoUrl: string;
  picks: string[];
  max: number;
  limitHit: boolean;
  onPicks: (r: { next: string[]; limitHit: boolean }) => void;
  onRetake: () => void;
}) {
  const t = useTranslations();
  const { surgical, nonSurgical } = groupRecommendations(result);
  const all = [...nonSurgical, ...surgical].map((r) => r.procedureId);
  const allSelected = all.slice(0, max).length > 0 && all.slice(0, max).every((id) => picks.includes(id));

  return (
    <div className="animate-step">
      <div className="mb-5 flex items-center gap-3.5">
        {/* eslint-disable-next-line @next/next/no-img-element -- local blob */}
        <img src={photoUrl} alt="" className="size-16 rounded-sm object-cover" />
        <div className="min-w-0 flex-1">
          <p className="text-[20px] leading-tight font-black">{t('fhObResultTitle')}</p>
          <p className="mt-1 text-[12.5px] leading-snug text-ink-sub">{t('webFhScoreNote')}</p>
        </div>
        <button
          type="button"
          onClick={onRetake}
          aria-label={t('fhObRetake')}
          className="flex size-11 items-center justify-center rounded-full text-ink/60 hover:bg-tint"
        >
          <RefreshCw className="size-5" aria-hidden />
        </button>
      </div>

      <QualityCard result={result} />

      {result.dimensions.length > 0 && (
        <section className="mt-5">
          <h2 className="mb-2.5 text-[12px] font-extrabold tracking-wider text-ink-sub">{t('webFhSectionAnalysis')}</h2>
          <ul className="flex flex-col gap-2">
            {result.dimensions.map((d) => (
              <DimensionCard key={d.id} d={d} />
            ))}
          </ul>
        </section>
      )}

      <div className="mt-7 flex items-center justify-between">
        <h2 className="text-[12px] font-extrabold tracking-wider text-ink-sub">{t('webFhSectionGuidance')}</h2>
        {all.length > 0 && (
          <button
            type="button"
            onClick={() => onPicks(toggleAll(picks, all, max))}
            className="min-h-11 px-1 text-[13px] font-bold text-primary-strong"
          >
            {allSelected ? t('webFhClearAll') : t('webFhSelectAll')}
          </button>
        )}
      </div>
      {limitHit && (
        <p role="status" className="mt-1 text-[13px] font-semibold text-primary-strong">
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
                    onToggle={() => onPicks(togglePick(picks, item.procedureId, max))}
                  />
                ))}
              </div>
            </section>
          ),
      )}
      {all.length === 0 && <p className="mt-3 rounded-sm bg-surface p-4 text-[13.5px] text-ink-sub">{t('webFhNoDeviation')}</p>}

      <NotRecommended items={result.not_recommended} />
      {result.disclaimer && <p className="mt-6 text-[11.5px] leading-normal text-ink-faint">{result.disclaimer}</p>}
    </div>
  );
}

/** Mixed surgical + non-surgical picks: one simulation covers one category, so ask which first. */
export function CategorySheet({
  surgical,
  nonSurgical,
  onPick,
  onClose,
}: {
  surgical: string[];
  nonSurgical: string[];
  onPick: (c: ProcedureCategory) => void;
  onClose: () => void;
}) {
  const t = useTranslations();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 animate-step md:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="fh-sheet-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-lg bg-surface px-page-x pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] animate-slide-up md:rounded-lg md:pb-6"
      >
        <div className="flex justify-end">
          <button type="button" onClick={onClose} aria-label={t('webClose')} className="flex size-11 items-center justify-center rounded-full text-ink/60 hover:bg-tint">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <h2 id="fh-sheet-title" className="text-[20px] font-black">{t('webFhSheetTitle')}</h2>
        <p className="mt-1.5 text-body">{t('webFhSheetBody')}</p>
        <div className="mt-5 flex flex-col gap-2.5">
          <Button onClick={() => onPick('surgical')}>{t('webFhSheetSurgical', { count: surgical.length })}</Button>
          <Button variant="soft" onClick={() => onPick('non_surgical')}>
            {t('webFhSheetNonSurgical', { count: nonSurgical.length })}
          </Button>
        </div>
      </div>
    </div>
  );
}
