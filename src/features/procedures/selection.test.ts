import { describe, expect, it } from 'vitest';
import { canGenerate, initialSelection, procedureName, recallSelection, rememberSelection } from './selection';

describe('procedure catalog selection (§8.5)', () => {
  it('keeps only available preselected IDs, deduped and capped', () => {
    expect(initialSelection(['rhinoplasty', 'nope', 'rhinoplasty', 'facelift', 'otoplasty', 'brow_lift'], ['rhinoplasty', 'facelift', 'otoplasty', 'brow_lift'], 3)).toEqual([
      'rhinoplasty',
      'facelift',
      'otoplasty',
    ]);
    expect(initialSelection([], ['a'], 3)).toEqual([]);
  });

  it('requires selection, photo, ownership and no running job', () => {
    const ok = { selected: 1, hasPhoto: true, ownershipConfirmed: true, busy: false, lockedByOther: false };
    expect(canGenerate(ok)).toBe(true);
    expect(canGenerate({ ...ok, selected: 0 })).toBe(false);
    expect(canGenerate({ ...ok, hasPhoto: false })).toBe(false);
    expect(canGenerate({ ...ok, ownershipConfirmed: false })).toBe(false);
    expect(canGenerate({ ...ok, busy: true })).toBe(false);
    expect(canGenerate({ ...ok, lockedByOther: true })).toBe(false);
  });

  it('names procedures like mobile', () => {
    const t = (k: string) => `T:${k}`;
    expect(procedureName('rhinoplasty', 'Nose', 'en', () => true, t)).toBe('T:proc_rhinoplasty');
    expect(procedureName('new_one', 'New One', 'en', () => false, t)).toBe('New One');
    expect(procedureName('new_one', 'New One', 'tr', () => false, t)).toBe('T:procUnknownName');
  });
});

describe('selection memory across the hard paywall page', () => {
  const mem = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } as unknown as Storage;
  };
  it('restores the picks for the same entry preselect only', () => {
    const s = mem();
    rememberSelection('surgical', 'rhinoplasty', { ids: ['rhinoplasty', 'facelift'], intensity: 'defined' }, s);
    expect(recallSelection('surgical', 'rhinoplasty', s)).toEqual({ ids: ['rhinoplasty', 'facelift'], intensity: 'defined' });
    expect(recallSelection('surgical', 'brow_lift', s)).toBeNull(); // new Face Harmony picks start fresh
    expect(recallSelection('non_surgical', 'rhinoplasty', s)).toBeNull();
  });
  it('ignores tampered values', () => {
    const s = mem();
    s.setItem('aura_catalog_selection_v1:surgical', JSON.stringify({ preselectKey: '', ids: ['a', 1], intensity: 'max' }));
    expect(recallSelection('surgical', '', s)).toEqual({ ids: ['a'], intensity: undefined });
  });
});
