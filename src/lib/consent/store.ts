'use client';

import { create } from 'zustand';
import {
  CONSENT_COOKIE,
  CONSENT_MAX_AGE_SECONDS,
  decodeConsent,
  encodeConsent,
  readCookie,
  type ConsentChoices,
  type ConsentRecord,
} from './consent';

interface ConsentState {
  /** False until the cookie has been read on the client. */
  ready: boolean;
  record: ConsentRecord | null;
  /** Preferences sheet open (banner "Customize" or Settings). */
  prefsOpen: boolean;
  load: () => void;
  decide: (choices: ConsentChoices) => void;
  openPrefs: () => void;
  closePrefs: () => void;
}

export const useConsent = create<ConsentState>()((set) => ({
  ready: false,
  record: null,
  prefsOpen: false,
  load: () => set({ ready: true, record: decodeConsent(readCookie(document.cookie, CONSENT_COOKIE)) }),
  decide: (choices) => {
    const value = encodeConsent(choices);
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${CONSENT_COOKIE}=${value}; Path=/; Max-Age=${CONSENT_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
    set({ record: decodeConsent(value), prefsOpen: false });
  },
  openPrefs: () => set({ prefsOpen: true }),
  closePrefs: () => set({ prefsOpen: false }),
}));

/** Current choices; everything off until the user opted in. */
export function currentConsent(): ConsentChoices {
  const r = useConsent.getState().record;
  return { analytics: r?.analytics === true, marketing: r?.marketing === true };
}
