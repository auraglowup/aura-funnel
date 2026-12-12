import { describe, expect, it } from 'vitest';
import {
  CATALOG_IDS,
  categoryOfCatalogId,
  HARMONY_TO_CATALOG,
  normalizeCategory,
  splitByCategory,
  toCatalogId,
} from './catalog-mapping';

describe('HARMONY_TO_CATALOG', () => {
  it('maps onto all 18 catalog IDs exactly once', () => {
    const targets = Object.values(HARMONY_TO_CATALOG).sort();
    expect(targets).toEqual([...CATALOG_IDS.surgical, ...CATALOG_IDS.non_surgical].sort());
  });
  it('toCatalogId accepts harmony IDs and catalog IDs, rejects unknowns', () => {
    expect(toCatalogId('nose_reshaping')).toBe('rhinoplasty');
    expect(toCatalogId('rhinoplasty')).toBe('rhinoplasty');
    expect(toCatalogId('liposuction')).toBeNull(); // onboarding-only ID (§13 #6)
  });
});

describe('category helpers', () => {
  it('splits mixed picks so one simulation = one category', () => {
    expect(splitByCategory(['lip_filler', 'rhinoplasty', 'lip_filler', 'bogus', 'facelift'])).toEqual({
      surgical: ['rhinoplasty', 'facelift'],
      non_surgical: ['lip_filler'],
    });
  });
  it('categoryOfCatalogId', () => {
    expect(categoryOfCatalogId('skin_booster')).toBe('non_surgical');
    expect(categoryOfCatalogId('lip_lift')).toBe('surgical');
  });
  it('normalizes onboarding "nonsurgical" to API "non_surgical" (§13 #7)', () => {
    expect(normalizeCategory('nonsurgical')).toBe('non_surgical');
    expect(normalizeCategory('non-surgical')).toBe('non_surgical');
    expect(normalizeCategory('surgical')).toBe('surgical');
    expect(normalizeCategory('makeup')).toBeNull();
  });
});
