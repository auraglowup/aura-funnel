/**
 * One generation at a time per user, across tabs (§6.6, CONCURRENT_LIMIT).
 *
 * The lock lives in localStorage with a short TTL that the owner refreshes while
 * the job runs (so a closed tab frees it quickly). BroadcastChannel + the `storage`
 * event tell other tabs immediately; the TTL check covers tabs opened later.
 */
export const JOB_LOCK_KEY = 'aura_job_lock_v1';
export const JOB_CHANNEL = 'aura_jobs';
export const LOCK_TTL_MS = 20_000;
export const LOCK_HEARTBEAT_MS = 5_000;
const TAB_ID_KEY = 'aura_tab_id';

export interface LockRecord {
  owner: string;
  expiresAt: number;
}

type KV = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function parseLock(raw: string | null): LockRecord | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<LockRecord>;
    return typeof v.owner === 'string' && typeof v.expiresAt === 'number'
      ? { owner: v.owner, expiresAt: v.expiresAt }
      : null;
  } catch {
    return null;
  }
}

export function isLockedByOther(lock: LockRecord | null, owner: string, now: number): boolean {
  return !!lock && lock.owner !== owner && lock.expiresAt > now;
}

/** Stable per tab (survives reloads, so a refreshed tab still owns its lock). */
export function tabId(storage: KV | null = safe(() => window.sessionStorage)): string {
  const existing = storage?.getItem(TAB_ID_KEY);
  if (existing) return existing;
  const id = crypto.randomUUID();
  storage?.setItem(TAB_ID_KEY, id);
  return id;
}

function safe<T>(f: () => T): T | null {
  try {
    return f();
  } catch {
    return null;
  }
}

export interface JobLock {
  owner: string;
  /** false when another live tab holds the lock */
  acquire(): boolean;
  heartbeat(): void;
  release(): void;
  heldByOther(): boolean;
  /** Called whenever the lock may have changed in another tab. */
  subscribe(cb: () => void): () => void;
}

export function createJobLock({
  storage = safe(() => window.localStorage),
  owner = tabId(),
  now = Date.now,
  channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(JOB_CHANNEL),
}: {
  storage?: KV | null;
  owner?: string;
  now?: () => number;
  channel?: Pick<BroadcastChannel, 'postMessage' | 'addEventListener' | 'removeEventListener'> | null;
} = {}): JobLock {
  const read = () => parseLock(storage?.getItem(JOB_LOCK_KEY) ?? null);
  const write = () => storage?.setItem(JOB_LOCK_KEY, JSON.stringify({ owner, expiresAt: now() + LOCK_TTL_MS }));
  const notify = () => channel?.postMessage({ type: 'lock-changed' });

  return {
    owner,
    acquire() {
      if (isLockedByOther(read(), owner, now())) return false;
      write();
      // Two tabs racing within the same tick: last writer wins, the loser sees it here.
      if (read()?.owner !== owner) return false;
      notify();
      return true;
    },
    heartbeat() {
      if (read()?.owner === owner) write();
    },
    release() {
      if (read()?.owner === owner) {
        storage?.removeItem(JOB_LOCK_KEY);
        notify();
      }
    },
    heldByOther: () => isLockedByOther(read(), owner, now()),
    subscribe(cb) {
      const onMsg = () => cb();
      const onStorage = (e: StorageEvent) => {
        if (e.key === JOB_LOCK_KEY) cb();
      };
      channel?.addEventListener('message', onMsg);
      if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
      return () => {
        channel?.removeEventListener('message', onMsg);
        if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
      };
    },
  };
}
