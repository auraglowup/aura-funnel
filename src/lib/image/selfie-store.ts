/** Selfie blobs live in IndexedDB, not as paths or in localStorage (§7, §9.4). */
import { del, get, set } from 'idb-keyval';

export const ONBOARDING_SELFIE_KEY = 'aura_ob_selfie_v1';

export async function saveSelfie(blob: Blob, key = ONBOARDING_SELFIE_KEY): Promise<string | null> {
  try {
    await set(key, blob);
    return key;
  } catch {
    return null; // private mode / storage blocked: keep going without persistence
  }
}

export async function loadSelfie(key: string): Promise<Blob | null> {
  try {
    const v = await get(key);
    return v instanceof Blob ? v : null;
  } catch {
    return null;
  }
}

export async function deleteSelfie(key: string): Promise<void> {
  try {
    await del(key);
  } catch {
    // ignore
  }
}
