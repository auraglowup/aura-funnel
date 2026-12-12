'use client';

import { AlertTriangle, Check, Info } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { FaceHarmonyResult } from '@/lib/api/types';
import { hasQualityWarning } from './selection';

export type Recommendation = FaceHarmonyResult['recommendations'][number];
type Dimension = FaceHarmonyResult['dimensions'][number];

export function PickCard({ item, selected, onToggle }: { item: Recommendation; selected: boolean; onToggle: () => void }) {
  const t = useTranslations();
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      onClick={onToggle}
      className={`flex w-full items-start gap-3 rounded-sm border-[1.5px] bg-surface p-3.5 text-left transition-colors ${
        selected ? 'border-primary bg-tint' : 'border-ink/10'
      }`}
    >
      <span
        aria-hidden
        className={`mt-0.5 flex size-[22px] shrink-0 items-center justify-center rounded-full border-[1.6px] ${
          selected ? 'border-primary bg-primary text-white' : 'border-ink/25'
        }`}
      >
        {selected && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-3 text-[14px] leading-snug font-semibold text-ink">{item.reason}</span>
        <span className="mt-1 block text-[12px] font-semibold text-primary-strong">
          {t('fhRelevance', { score: item.relevanceScore })}
        </span>
      </span>
    </button>
  );
}

export function QualityCard({ result }: { result: FaceHarmonyResult }) {
  const t = useTranslations();
  if (!hasQualityWarning(result)) return null;
  return (
    <div className="flex gap-3 rounded-sm bg-warning-tint p-3.5 text-[13px] leading-snug text-ink">
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
      <div>
        <p className="font-bold">{t('fhQualityTitle')}</p>
        <p className="mt-0.5">{result.quality.observation || t('webFhAssessed')}</p>
        {result.quality.issues.length > 0 && (
          <ul className="mt-1 list-disc pl-4">
            {result.quality.issues.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

const IMPORTANCE_KEY: Record<string, string> = { high: 'webFhImpHigh', medium: 'webFhImpMedium', low: 'webFhImpLow' };

function ScoreRing({ score }: { score: number }) {
  const pct = Math.max(0, Math.min(100, score));
  return (
    <span
      className="relative flex size-12 shrink-0 items-center justify-center rounded-full"
      style={{ background: `conic-gradient(#e56ba8 ${pct * 3.6}deg, var(--track) 0deg)` }}
    >
      <span className="flex size-[38px] items-center justify-center rounded-full bg-surface text-[12.5px] font-black text-primary-strong">
        {pct}%
      </span>
    </span>
  );
}

export function DimensionCard({ d }: { d: Dimension }) {
  const t = useTranslations();
  const imp = IMPORTANCE_KEY[d.importance];
  return (
    <li className="flex gap-3.5 rounded-sm bg-surface p-3.5 shadow-soft">
      <ScoreRing score={d.alignmentScore} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="flex-1 text-[14.5px] font-extrabold">{t.has(`fhDim_${d.id}`) ? t(`fhDim_${d.id}`) : d.id}</p>
          {imp && d.deviation !== 'none' && (
            <span className="rounded-pill bg-tint px-2 py-0.5 text-[10.5px] font-extrabold tracking-wide text-primary-strong">
              {t(imp)}
            </span>
          )}
        </div>
        {d.observation && <p className="mt-1 text-[13px] leading-snug text-ink-sub">{d.observation}</p>}
      </div>
    </li>
  );
}

export function NotRecommended({ items }: { items: FaceHarmonyResult['not_recommended'] }) {
  const t = useTranslations();
  const valid = items.filter((i) => i.reason);
  if (!valid.length) return null;
  return (
    <section className="mt-6">
      <h2 className="mb-2.5 text-[12px] font-extrabold tracking-wider text-ink-sub">{t('webFhNotRecommended')}</h2>
      <ul className="flex flex-col gap-2">
        {valid.map((i) => (
          <li key={i.procedureId + i.reason} className="flex gap-2.5 rounded-sm bg-surface/70 p-3 text-[13px] text-ink-sub">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            {i.reason}
          </li>
        ))}
      </ul>
    </section>
  );
}
