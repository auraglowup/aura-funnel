import { describe, expect, it } from 'vitest';
import { faceHarmonyResultSchema } from '@/lib/api/schemas';
import {
  catalogHref,
  groupRecommendations,
  hasQualityWarning,
  initialPicks,
  simulateTarget,
  toggleAll,
  togglePick,
} from './selection';

const result = faceHarmonyResultSchema.parse({
  status: 'ok',
  recommendations: [
    { procedureId: 'lip_filler', category: 'non_surgical', priority: 'primary' },
    { procedureId: 'nose_reshaping', category: 'surgical', priority: 'primary' },
    { procedureId: 'skin_boosters', category: 'non_surgical', priority: 'secondary' },
    { procedureId: 'chin_filler', category: 'non_surgical', priority: 'primary' },
    { procedureId: 'brow_lift', category: 'surgical', priority: 'primary' },
  ],
});

describe('Face Harmony selection', () => {
  it('preselects primaries up to the limit', () => {
    expect(initialPicks(result, 3)).toEqual(['lip_filler', 'nose_reshaping', 'chin_filler']);
  });
  it('toggle respects the limit and reports it', () => {
    expect(togglePick(['a', 'b'], 'c', 3)).toEqual({ next: ['a', 'b', 'c'], limitHit: false });
    expect(togglePick(['a', 'b', 'c'], 'd', 3)).toEqual({ next: ['a', 'b', 'c'], limitHit: true });
    expect(togglePick(['a', 'b', 'c'], 'b', 3)).toEqual({ next: ['a', 'c'], limitHit: false });
  });
  it('groups by category', () => {
    const g = groupRecommendations(result);
    expect(g.surgical.map((r) => r.procedureId)).toEqual(['nose_reshaping', 'brow_lift']);
    expect(g.nonSurgical).toHaveLength(3);
  });
  it('flags quality warnings', () => {
    expect(hasQualityWarning(result)).toBe(false);
    expect(hasQualityWarning(faceHarmonyResultSchema.parse({}))).toBe(true); // status defaults to limited
  });
});

describe('toggleAll / simulateTarget (§8.4)', () => {
  it('select all fills up to max, then clears', () => {
    expect(toggleAll([], ['a', 'b', 'c', 'd'], 3)).toEqual({ next: ['a', 'b', 'c'], limitHit: true });
    expect(toggleAll(['a', 'b', 'c'], ['a', 'b', 'c', 'd'], 3)).toEqual({ next: [], limitHit: false });
    expect(toggleAll(['b'], ['a', 'b'], 3)).toEqual({ next: ['a', 'b'], limitHit: false });
    expect(toggleAll([], [], 3)).toEqual({ next: [], limitHit: false });
  });

  it('routes a single-category pick straight to the catalog with mapped IDs', () => {
    expect(simulateTarget(['nose_reshaping', 'eyelid_surgery'], 3)).toEqual({
      kind: 'single',
      category: 'surgical',
      ids: ['rhinoplasty', 'blepharoplasty'],
    });
    expect(simulateTarget(['lip_filler', 'unknown_thing'], 3)).toEqual({
      kind: 'single',
      category: 'non_surgical',
      ids: ['lip_filler'],
    });
  });

  it('asks which group when the pick mixes categories', () => {
    expect(simulateTarget(['nose_reshaping', 'lip_filler', 'botox_upper'], 3)).toEqual({
      kind: 'choose',
      surgical: ['rhinoplasty'],
      nonSurgical: ['lip_filler', 'botox_upper_face'],
    });
    expect(simulateTarget(['unknown'], 3)).toEqual({ kind: 'none' });
  });

  it('builds the catalog link', () => {
    expect(catalogHref('non_surgical', ['lip_filler'])).toEqual({
      pathname: '/app/procedures/non-surgical',
      query: { preselect: 'lip_filler' },
    });
  });
});
