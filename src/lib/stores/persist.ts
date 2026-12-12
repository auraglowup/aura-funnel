'use client';

import { useEffect, useState } from 'react';
import { createJSONStorage, type StateStorage } from 'zustand/middleware';

/** localStorage that never throws (private mode, blocked storage, SSR). */
const safeLocalStorage: StateStorage = {
  getItem: (k) => {
    try {
      return typeof window === 'undefined' ? null : window.localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  setItem: (k, v) => {
    try {
      window.localStorage.setItem(k, v);
    } catch {
      // storage full / disabled — state stays in memory
    }
  },
  removeItem: (k) => {
    try {
      window.localStorage.removeItem(k);
    } catch {
      // ignore
    }
  },
};

/**
 * Mobile stores these keys as raw JSON (no envelope), so we persist the plain
 * shape — same keys, same JSON (§7) — instead of zustand's `{state, version}`.
 */
export function rawJsonStorage<S>() {
  const json = createJSONStorage<S>(() => safeLocalStorage)!;
  return {
    getItem: (name: string) => {
      const raw = safeLocalStorage.getItem(name) as string | null;
      if (!raw) return null;
      try {
        return { state: JSON.parse(raw) as S, version: 0 };
      } catch {
        return null;
      }
    },
    setItem: (name: string, value: { state: S }) => safeLocalStorage.setItem(name, JSON.stringify(value.state)),
    removeItem: json.removeItem,
  };
}

interface PersistApi {
  persist: { hasHydrated: () => boolean; onFinishHydration: (fn: () => void) => () => void };
}

/** True once a persisted store has loaded from storage (avoids SSR/client mismatch). */
export function useHydrated(store: PersistApi): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    if (store.persist.hasHydrated()) setHydrated(true);
    return store.persist.onFinishHydration(() => setHydrated(true));
  }, [store]);
  return hydrated;
}
