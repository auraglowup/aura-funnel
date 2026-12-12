import type { ProcedureCategory } from './types';

/** Face Harmony recommendation IDs → procedure catalog IDs (§6.4). */
export const HARMONY_TO_CATALOG: Readonly<Record<string, string>> = {
  nose_reshaping: 'rhinoplasty',
  facelift: 'facelift',
  eyelid_surgery: 'blepharoplasty',
  chin_surgery: 'genioplasty',
  cheek_contouring: 'buccal_fat_removal',
  ear_reshaping: 'otoplasty',
  neck_lift: 'neck_lift',
  brow_lift: 'brow_lift',
  lip_lift: 'lip_lift',
  botox_upper: 'botox_upper_face',
  jawline_slimming: 'botox_masseter',
  lip_filler: 'lip_filler',
  cheek_filler: 'cheek_filler',
  under_eye_filler: 'tear_trough_filler',
  chin_filler: 'chin_filler',
  laser_resurfacing: 'laser_resurfacing',
  pigmentation_treatment: 'pigment_laser',
  skin_boosters: 'skin_booster',
};

/** The 18 catalog IDs (§6.3). */
export const CATALOG_IDS: Readonly<Record<ProcedureCategory, readonly string[]>> = {
  surgical: [
    'rhinoplasty',
    'facelift',
    'blepharoplasty',
    'genioplasty',
    'buccal_fat_removal',
    'otoplasty',
    'neck_lift',
    'brow_lift',
    'lip_lift',
  ],
  non_surgical: [
    'botox_upper_face',
    'botox_masseter',
    'lip_filler',
    'cheek_filler',
    'tear_trough_filler',
    'chin_filler',
    'laser_resurfacing',
    'pigment_laser',
    'skin_booster',
  ],
};

/** Accepts a harmony ID or an already-mapped catalog ID. Unknown → null. */
export function toCatalogId(id: string): string | null {
  if (id in HARMONY_TO_CATALOG) return HARMONY_TO_CATALOG[id];
  return categoryOfCatalogId(id) ? id : null;
}

export function categoryOfCatalogId(catalogId: string): ProcedureCategory | null {
  if (CATALOG_IDS.surgical.includes(catalogId)) return 'surgical';
  if (CATALOG_IDS.non_surgical.includes(catalogId)) return 'non_surgical';
  return null;
}

/** Split catalog IDs by category; one simulation covers one category (§6.3 rule 2, §8.4). */
export function splitByCategory(catalogIds: readonly string[]): Record<ProcedureCategory, string[]> {
  const out: Record<ProcedureCategory, string[]> = { surgical: [], non_surgical: [] };
  for (const id of catalogIds) {
    const c = categoryOfCatalogId(id);
    if (c && !out[c].includes(id)) out[c].push(id);
  }
  return out;
}

/** Onboarding uses 'nonsurgical', the API uses 'non_surgical' (§13 #7). Normalize at the boundary. */
export function normalizeCategory(value: string | null | undefined): ProcedureCategory | null {
  if (value === 'surgical') return 'surgical';
  if (value === 'non_surgical' || value === 'nonsurgical' || value === 'non-surgical') return 'non_surgical';
  return null;
}

/** URL segment used by /app/procedures/[category] (§2 row 9). */
export const categoryToSlug = (c: ProcedureCategory) => (c === 'surgical' ? 'surgical' : 'non-surgical');
