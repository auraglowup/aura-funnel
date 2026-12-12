import { categoryToSlug, splitByCategory, toCatalogId } from '@/lib/api/catalog-mapping';
import type { FaceHarmonyResult, ProcedureCategory } from '@/lib/api/types';

/** Toggle a pick, refusing to exceed `max` (one constant, §13 #2). */
export function togglePick(
  selected: readonly string[],
  id: string,
  max: number,
): { next: string[]; limitHit: boolean } {
  if (selected.includes(id)) return { next: selected.filter((x) => x !== id), limitHit: false };
  if (selected.length >= max) return { next: [...selected], limitHit: true };
  return { next: [...selected, id], limitHit: false };
}

/** Mobile preselects `primary` recommendations, capped at the limit. */
export function initialPicks(result: FaceHarmonyResult, max: number): string[] {
  return [
    ...new Set(
      result.recommendations.filter((r) => r.priority === 'primary' && r.procedureId).map((r) => r.procedureId),
    ),
  ].slice(0, max);
}

export function groupRecommendations(result: FaceHarmonyResult) {
  const valid = result.recommendations.filter((r) => r.procedureId);
  return {
    surgical: valid.filter((r) => r.category === 'surgical'),
    nonSurgical: valid.filter((r) => r.category !== 'surgical'),
  };
}

/** Quality warning card when status is 'limited' or issues are reported (§6.4). */
export const hasQualityWarning = (r: FaceHarmonyResult) => r.status === 'limited' || r.quality.issues.length > 0;

/**
 * "Select all" / "Clear all" (face_harmony_screen.dart). Select-all fills up to `max`
 * in list order; when everything selectable is already picked it clears.
 */
export function toggleAll(
  selected: readonly string[],
  ids: readonly string[],
  max: number,
): { next: string[]; limitHit: boolean } {
  const unique = [...new Set(ids)];
  const target = unique.slice(0, max);
  if (target.length > 0 && target.every((id) => selected.includes(id))) return { next: [], limitHit: false };
  return { next: target, limitHit: unique.length > max };
}

export type SimulateTarget =
  | { kind: 'none' }
  | { kind: 'single'; category: ProcedureCategory; ids: string[] }
  | { kind: 'choose'; surgical: string[]; nonSurgical: string[] };

/**
 * Where the sticky "Create simulation" CTA goes (§8.4 item 7). One simulation covers
 * one category, so a mixed pick asks which group to start with.
 */
export function simulateTarget(picks: readonly string[], max: number): SimulateTarget {
  const ids = picks.map(toCatalogId).filter((x): x is string => x !== null);
  const split = splitByCategory(ids);
  const surgical = split.surgical.slice(0, max);
  const nonSurgical = split.non_surgical.slice(0, max);
  if (surgical.length && nonSurgical.length) return { kind: 'choose', surgical, nonSurgical };
  if (surgical.length) return { kind: 'single', category: 'surgical', ids: surgical };
  if (nonSurgical.length) return { kind: 'single', category: 'non_surgical', ids: nonSurgical };
  return { kind: 'none' };
}

export const catalogHref = (category: ProcedureCategory, ids: readonly string[]) => ({
  pathname: `/app/procedures/${categoryToSlug(category)}`,
  query: ids.length ? { preselect: ids.join(',') } : undefined,
});
