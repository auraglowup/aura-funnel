/**
 * "Delete all my results" (§14.5 GDPR/KVKK). Deletes every procedure preview
 * and look on the backend for this device via the existing DELETE endpoints.
 * There is no bulk endpoint yet, so it pages through the lists.
 * Account-level deletion waits for the auth decision (§19 Q2).
 */
export interface ResultSource {
  /** Returns ids of the first page (offset 0) and the total. */
  page: () => Promise<{ ids: string[]; total: number }>;
  remove: (id: string) => Promise<unknown>;
}

export interface DeleteReport {
  deleted: number;
  failed: number;
}

const MAX_ROUNDS = 50;

/** Repeatedly delete the first page until it is empty or nothing more can be deleted. */
export async function deleteAllFrom(src: ResultSource, concurrency = 3): Promise<DeleteReport> {
  let deleted = 0;
  const failedIds = new Set<string>();
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const { ids } = await src.page();
    const todo = ids.filter((id) => !failedIds.has(id));
    if (todo.length === 0) break;
    for (let i = 0; i < todo.length; i += concurrency) {
      const batch = todo.slice(i, i + concurrency);
      const results = await Promise.allSettled(batch.map((id) => src.remove(id)));
      results.forEach((r, k) => {
        if (r.status === 'fulfilled') deleted++;
        else failedIds.add(batch[k]);
      });
    }
  }
  return { deleted, failed: failedIds.size };
}

export async function deleteAllResults(sources: ResultSource[]): Promise<DeleteReport> {
  const out: DeleteReport = { deleted: 0, failed: 0 };
  for (const s of sources) {
    const r = await deleteAllFrom(s);
    out.deleted += r.deleted;
    out.failed += r.failed;
  }
  return out;
}
