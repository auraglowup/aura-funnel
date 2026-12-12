'use client';

import { useQuery } from '@tanstack/react-query';
import { Camera, Check, Crown, Images, RefreshCw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { FlowHeader, StateCard } from '@/components/app/page-header';
import { usePhotoPicker } from '@/components/selfie/use-photo-picker';
import { Button } from '@/components/ui/button';
import { ConsentCheck } from '@/components/ui/consent-check';
import { decidedValue, DECISIONS, maxProceduresPerPreview } from '@/config/pending-decisions';
import { CreditNotice } from '@/features/credits/credit-banner';
import { generateLabel } from '@/features/credits/credit-state';
import { useCredits } from '@/features/credits/use-credits';
import { togglePick } from '@/features/face-harmony/selection';
import { GeneratingOverlay } from '@/features/generation/generating-overlay';
import { useGeneration } from '@/features/generation/use-generation';
import { proceduresApi } from '@/lib/api/procedures';
import { DEFAULT_PROCEDURE_INTENSITY, type ProcedureCategory, type ProcedureIntensity, type ProcedureItem } from '@/lib/api/types';
import { blobToBase64 } from '@/lib/image/normalize';
import { loadSelfie, saveSelfie } from '@/lib/image/selfie-store';
import { fingerprintOf } from '@/lib/jobs/request-id';
import { useOnboarding } from '@/lib/stores/onboarding';
import { canGenerate, initialSelection, INTENSITIES, INTENSITY_KEY, procedureName, recallSelection, rememberSelection } from './selection';

interface Photo {
  base64: string;
  url: string;
}

const PREVIEW_REQUIRES_PRO = decidedValue(DECISIONS.previewRequiresPro) === true;

export const catalogQueryKey = (c: ProcedureCategory) => ['catalog', c] as const;

function Bars({ n, active }: { n: number; active: boolean }) {
  return (
    <span aria-hidden className="flex items-end gap-[3px]">
      {[1, 2, 3].map((b) => (
        <span
          key={b}
          className={`w-[5px] rounded-full ${b <= n ? (active ? 'bg-primary' : 'bg-ink/45') : 'bg-ink/12'}`}
          style={{ height: 5 + b * 4 }}
        />
      ))}
    </span>
  );
}

function ProcedureCard({ item, selected, onToggle }: { item: ProcedureItem; selected: boolean; onToggle: () => void }) {
  const t = useTranslations();
  const locale = useLocale();
  const name = procedureName(item.id, item.displayName, locale, t.has, t);
  const descKey = `proc_${item.id}_desc`;
  const desc = t.has(descKey) ? t(descKey) : locale === 'tr' ? '' : item.shortDescription;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      onClick={onToggle}
      className={`relative flex min-h-[108px] flex-col rounded-sm border-[1.5px] p-3.5 text-left transition-colors ${
        selected ? 'border-primary bg-tint' : 'border-ink/8 bg-surface'
      }`}
    >
      <span className="flex items-start gap-2">
        <span className="flex-1 text-[14.5px] leading-tight font-extrabold">{name}</span>
        <span
          aria-hidden
          className={`flex size-[22px] shrink-0 items-center justify-center rounded-full border-[1.6px] ${
            selected ? 'border-primary bg-primary text-white' : 'border-ink/25'
          }`}
        >
          {selected && <Check className="size-3.5" strokeWidth={3} />}
        </span>
      </span>
      {desc && <span className="mt-1.5 line-clamp-3 text-[12px] leading-snug text-ink-sub">{desc}</span>}
      {item.requiresPro && (
        <span className="mt-auto flex w-fit items-center gap-1 pt-2 text-[10.5px] font-extrabold text-primary-strong">
          <Crown className="size-3" aria-hidden />
          {t('gtProBadge')}
        </span>
      )}
    </button>
  );
}

function SectionTitle({ title, sub, trailing }: { title: string; sub?: string; trailing?: React.ReactNode }) {
  return (
    <div className="mt-7 mb-3 flex items-end gap-3">
      <div className="min-w-0 flex-1">
        <h2 className="text-section-title">{title}</h2>
        {sub && <p className="mt-0.5 text-[13px] text-ink-sub">{sub}</p>}
      </div>
      {trailing}
    </div>
  );
}

/** procedure_catalog_screen.dart (§8.5). */
export function ProcedureCatalog({ category, preselect }: { category: ProcedureCategory; preselect: string[] }) {
  const t = useTranslations();
  const max = maxProceduresPerPreview().value;
  const isSurgical = category === 'surgical';
  const credits = useCredits();

  const catalog = useQuery({
    queryKey: catalogQueryKey(category),
    queryFn: () => proceduresApi.catalog(category),
    staleTime: 60 * 60_000,
  });

  const [selected, setSelected] = useState<string[] | null>(null);
  const [limitHit, setLimitHit] = useState(false);
  const [intensity, setIntensity] = useState<ProcedureIntensity>(DEFAULT_PROCEDURE_INTENSITY);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [ownership, setOwnership] = useState(false);

  // Apply the preselect once the catalog is known — or, coming back from the hard
  // paywall page (Back / after checkout), the selection made here in this tab.
  const items = catalog.data?.procedures ?? [];
  const preselectKey = preselect.join(',');
  useEffect(() => {
    if (selected === null && catalog.data) {
      const known = catalog.data.procedures.map((p) => p.id);
      const saved = recallSelection(category, preselectKey);
      setSelected(initialSelection(saved?.ids ?? preselect, known, max));
      if (saved?.intensity) setIntensity(saved.intensity);
    }
  }, [catalog.data, preselect, preselectKey, category, max, selected]);
  const picks = selected ?? [];
  useEffect(() => {
    if (selected !== null) rememberSelection(category, preselectKey, { ids: selected, intensity });
  }, [category, preselectKey, selected, intensity]);

  const onPicked = useCallback((img: { blob: Blob; base64: string }) => {
    setPhoto((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return { base64: img.base64, url: URL.createObjectURL(img.blob) };
    });
    setOwnership(false); // §6.3 rule 1: resets with every new photo
    // Keep it across the checkout round-trip (hard paywall → Stripe → back here).
    void saveSelfie(img.blob).then((key) => key && useOnboarding.getState().setSelfieBlobKey(key));
  }, []);

  // Start from the Face Harmony selfie. Ownership must still be confirmed here.
  const selfieKey = useOnboarding((s) => s.selfieBlobKey);
  useEffect(() => {
    if (!selfieKey) return;
    let cancelled = false;
    void loadSelfie(selfieKey).then(async (blob) => {
      if (!blob || cancelled) return;
      const base64 = await blobToBase64(blob);
      if (!cancelled) setPhoto((p) => p ?? { base64, url: URL.createObjectURL(blob) });
    });
    return () => {
      cancelled = true;
    };
  }, [selfieKey]);
  const picker = usePhotoPicker(onPicked);
  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo]);

  const gen = useGeneration({ kind: 'procedure', fetchJob: proceduresApi.preview, maxProcedures: max });

  const generate = () => {
    if (!photo || !ownership || picks.length === 0) return;
    const ids = [...picks];
    void gen.run({
      fingerprint: fingerprintOf([category, intensity, ...ids], photo.base64),
      analytics: { procedure_ids: ids, intensity, category },
      adapter: {
        start: async (requestId) => {
          const r = await proceduresApi.start({
            requestId,
            procedureIds: ids,
            imageBase64: photo.base64,
            intensity,
            ownershipConfirmed: true,
          });
          return { id: r.previewId, status: r.status, cached: r.cached, estimatedSeconds: r.estimatedSeconds };
        },
        fetch: proceduresApi.preview,
      },
    });
  };

  const enabled = canGenerate({
    selected: picks.length,
    hasPhoto: !!photo,
    ownershipConfirmed: ownership,
    busy: gen.busy,
    lockedByOther: gen.lockedByOther,
  });
  const label = gen.state.phase === 'error' ? 'retry' : generateLabel(credits);
  const errorMsg = gen.state.phase === 'error' ? gen.state.message : null;

  return (
    <div>
      {picker.ui}
      {gen.state.phase === 'running' && (
        <GeneratingOverlay variant="procedure" estimatedSeconds={gen.state.estimatedSeconds} photoUrl={photo?.url ?? null} />
      )}
      <FlowHeader title={t(isSurgical ? 'gtCard1Title' : 'gtCard2Title')} backDisabled={gen.busy} />

      <main className="mx-auto max-w-2xl px-page-x pb-12">
        <CreditNotice />
        <p className="mt-4 text-body">{t(isSurgical ? 'procSurgicalDesc' : 'procNonSurgicalDesc')}</p>

        <SectionTitle
          title={t('procSelectTitle')}
          sub={t('webProcSelectSub', { max })}
          trailing={
            <span className="rounded-pill bg-tint px-3 py-1 text-[13px] font-extrabold text-primary-strong" aria-live="polite">
              {picks.length}/{max}
            </span>
          }
        />
        {catalog.isPending ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" aria-busy="true" aria-label={t('webLoading')}>
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-[108px] animate-pulse rounded-sm bg-surface/80" />
            ))}
          </div>
        ) : catalog.isError ? (
          <StateCard
            title={t('webConnTitle')}
            body={t('historyLoadError')}
            action={
              <Button variant="soft" onClick={() => void catalog.refetch()}>
                {t('aeRetry')}
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {items.map((item) => (
              <ProcedureCard
                key={item.id}
                item={item}
                selected={picks.includes(item.id)}
                onToggle={() => {
                  const r = togglePick(picks, item.id, max);
                  setSelected(r.next);
                  setLimitHit(r.limitHit);
                }}
              />
            ))}
          </div>
        )}
        {limitHit && (
          <p role="status" className="mt-2 text-[13px] font-semibold text-primary-strong">
            {t('fhSelectionLimit', { max })}
          </p>
        )}

        <SectionTitle title={t('procIntensityLabel')} sub={t('procIntensitySub')} />
        <div role="radiogroup" aria-label={t('procIntensityLabel')} className="grid grid-cols-3 gap-2.5">
          {INTENSITIES.map((lvl) => {
            const k = INTENSITY_KEY[lvl];
            const active = intensity === lvl;
            return (
              <button
                key={lvl}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setIntensity(lvl)}
                className={`relative flex flex-col items-start gap-2 rounded-sm border-[1.5px] p-3 text-left ${
                  active ? 'border-primary bg-tint' : 'border-ink/8 bg-surface'
                }`}
              >
                {lvl === 'natural' && (
                  <span className="absolute -top-2.5 right-2 rounded-pill bg-primary px-2 py-0.5 text-[10px] font-extrabold text-white">
                    {t('webProcRecommended')}
                  </span>
                )}
                <Bars n={k.bars} active={active} />
                <span className="text-[14px] font-extrabold">{t(k.label)}</span>
                <span className="text-[11.5px] leading-tight text-ink-sub">{t(k.caption)}</span>
              </button>
            );
          })}
        </div>

        <SectionTitle title={t('procPhotoTitle')} />
        {photo ? (
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element -- local blob */}
            <img src={photo.url} alt="" className="aspect-[4/5] max-h-[420px] w-full rounded-md object-cover" />
            <button
              type="button"
              onClick={picker.openCamera}
              disabled={gen.busy || picker.processing}
              className="absolute right-3 bottom-3 flex min-h-11 items-center gap-1.5 rounded-pill bg-ink/75 px-4 text-[13px] font-bold text-white backdrop-blur"
            >
              <RefreshCw className="size-4" aria-hidden />
              {t('fhObRetake')}
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-md border-2 border-dashed border-primary/30 bg-surface px-5 py-8 text-center">
            <Camera className="size-9 text-primary" aria-hidden />
            <p className="mt-2 text-[14px] text-ink-sub">{t('procPhotoPlaceholder')}</p>
            <div className="mt-5 flex w-full max-w-xs flex-col gap-2">
              <Button icon={<Camera className="size-4" />} onClick={picker.openCamera} loading={picker.processing}>
                {t('obAhaTakeSelfie')}
              </Button>
              <Button variant="outline" icon={<Images className="size-4" />} onClick={picker.openUpload} disabled={picker.processing}>
                {t('sgChooseGallery')}
              </Button>
            </div>
          </div>
        )}
        {picker.error && (
          <p role="alert" className="mt-3 text-center text-[13px] font-semibold text-danger">
            {t(picker.error)}
          </p>
        )}

        {photo && (
          <div className="mt-4">
            <ConsentCheck
              id="proc-ownership"
              checked={ownership}
              onChange={setOwnership}
              disabled={gen.busy}
              label={t('procOwnershipLabel')}
            />
          </div>
        )}

        {errorMsg && (
          <p role="alert" className="mt-4 rounded-sm bg-surface p-3.5 text-[13.5px] font-semibold text-danger shadow-soft">
            {t(errorMsg.key, errorMsg.values)}
          </p>
        )}
        {gen.lockedByOther && !gen.busy && (
          <p role="status" className="mt-4 rounded-sm bg-warning-tint p-3.5 text-[13px] font-semibold text-ink">
            {t('webJobOtherTab')}
          </p>
        )}

        <div className="mt-5">
          <Button disabled={!enabled} loading={gen.state.phase === 'preparing'} onClick={generate}>
            {label === 'retry'
              ? t('aeRetry')
              : label === 'pro'
                ? t('procProUnlimited')
                : PREVIEW_REQUIRES_PRO
                  ? t('webGenerateLocked')
                  : label === 'credit'
                    ? t('procTryWithCredit')
                    : t('procGenerateBtn')}
          </Button>
          <p className="mt-3 text-center text-[11.5px] leading-snug text-ink-faint">{t('procDisclaimerShort')}</p>
        </div>
      </main>
    </div>
  );
}
