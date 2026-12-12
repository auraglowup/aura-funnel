import { describe, expect, it } from 'vitest';
import { deleteAllFrom, deleteAllResults } from './delete-results';

function fakeSource(n: number, pageSize: number, failing: string[] = []) {
  const items = Array.from({ length: n }, (_, i) => `id${i}`);
  return {
    items,
    page: async () => ({ ids: items.slice(0, pageSize), total: items.length }),
    remove: async (id: string) => {
      if (failing.includes(id)) throw new Error('500');
      items.splice(items.indexOf(id), 1);
    },
  };
}

describe('delete all results', () => {
  it('pages until empty', async () => {
    const s = fakeSource(23, 10);
    expect(await deleteAllFrom(s)).toEqual({ deleted: 23, failed: 0 });
    expect(s.items).toEqual([]);
  });

  it('stops on items that keep failing instead of looping forever', async () => {
    const s = fakeSource(5, 10, ['id1', 'id3']);
    expect(await deleteAllFrom(s)).toEqual({ deleted: 3, failed: 2 });
    expect(s.items).toEqual(['id1', 'id3']);
  });

  it('sums several sources', async () => {
    expect(await deleteAllResults([fakeSource(2, 50), fakeSource(3, 50)])).toEqual({ deleted: 5, failed: 0 });
  });
});
