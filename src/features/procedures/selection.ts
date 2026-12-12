import type { ProcedureIntensity } from '@/lib/api/types';

/** `initialProcedureIds ∩ available`, capped at the limit (§8.5). */
export function initialSelection(preselect: readonly string[], available: readonly string[], max: number): string[] {
  const avail = new Set(available);
  return [...new Set(preselect)].filter((id) => avail.has(id)).slice(0, max);
}

/** Generate is enabled only with a selection, a photo, ownership confirmed and nothing running (§8.5). */
export function canGenerate(s: {
  selected: number;
  hasPhoto: boolean;
  ownershipConfirmed: boolean;
  busy: boolean;
  lockedByOther: boolean;
}): boolean {
  return s.selected > 0 && s.hasPhoto && s.ownershipConfirmed && !s.busy && !s.lockedByOther;
}

export const INTENSITIES: readonly ProcedureIntensity[] = ['subtle', 'natural', 'defined'];
export const INTENSITY_KEY: Record<ProcedureIntensity, { label: string; caption: string; bars: number }> = {
  subtle: { label: 'procIntensitySubtle', caption: 'procIntensitySubtleCap', bars: 1 },
  natural: { label: 'procIntensityNatural', caption: 'procIntensityNaturalCap', bars: 2 },
  defined: { label: 'procIntensityDefined', caption: 'procIntensityDefinedCap', bars: 3 },
};

/** `proc_<id>` copy when it exists; otherwise the server name (EN) or a neutral label (TR), like mobile. */
export function procedureName(
  id: string,
  fallback: string,
  locale: string,
  has: (k: string) => boolean,
  t: (k: string) => string,
): string {
  const key = `proc_${id}`;
  if (has(key)) return t(key);
  if (locale === 'tr' || !fallback) return t('procUnknownName');
  return fallback;
}

/**
 * The catalog selection, kept for this tab so the hard paywall page (a separate
 * route) can send the user back — via Back or after checkout — to the same picks.
 * Keyed by the entry preselect: arriving with new Face Harmony picks starts fresh.
 */
const SELECTION_KEY = 'aura_catalog_selection_v1';

interface SavedSelection {
  ids: string[];
  intensity?: ProcedureIntensity;
}

export function rememberSelection(category: string, preselectKey: string, s: SavedSelection, store: Storage | null = safeSession()): void {
  try {
    store?.setItem(`${SELECTION_KEY}:${category}`, JSON.stringify({ preselectKey, ...s }));
  } catch {
    // storage blocked: Back starts from the preselect
  }
}

export function recallSelection(category: string, preselectKey: string, store: Storage | null = safeSession()): SavedSelection | null {
  try {
    const raw = store?.getItem(`${SELECTION_KEY}:${category}`);
    const v = raw ? (JSON.parse(raw) as { preselectKey?: unknown; ids?: unknown; intensity?: unknown }) : null;
    if (!v || v.preselectKey !== preselectKey || !Array.isArray(v.ids)) return null;
    return {
      ids: v.ids.filter((x): x is string => typeof x === 'string'),
      intensity: INTENSITIES.find((i) => i === v.intensity),
    };
  } catch {
    return null;
  }
}

function safeSession(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}
