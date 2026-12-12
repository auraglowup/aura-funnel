'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Locale } from '@/config/app';
import { rawJsonStorage } from './persist';

/**
 * `aura_settings_v1` — same key/shape as mobile (§7), minus the premium flag:
 * entitlement is never read from or written to storage on the web (§5, §13 #1).
 * `themeMode` is kept for shape parity but ignored — light only (§13 #10).
 */
export interface SettingsData {
  locale: Locale | null;
  onboardingComplete: boolean;
  themeMode: string;
  notificationsEnabled: boolean;
  disclaimerAccepted: boolean;
}

export const SETTINGS_KEY = 'aura_settings_v1';

export const DEFAULT_SETTINGS: SettingsData = {
  locale: null,
  onboardingComplete: false,
  themeMode: 'light',
  notificationsEnabled: false,
  disclaimerAccepted: false,
};

/** Keep only known, well-typed fields (drops legacy/forged fields from storage). */
export function sanitizeSettings(raw: unknown): SettingsData {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const bool = (k: keyof SettingsData) =>
    typeof r[k] === 'boolean' ? (r[k] as boolean) : (DEFAULT_SETTINGS[k] as boolean);
  return {
    locale: r.locale === 'en' || r.locale === 'tr' ? r.locale : null,
    onboardingComplete: bool('onboardingComplete'),
    themeMode: typeof r.themeMode === 'string' ? r.themeMode : DEFAULT_SETTINGS.themeMode,
    notificationsEnabled: bool('notificationsEnabled'),
    disclaimerAccepted: bool('disclaimerAccepted'),
  };
}

interface SettingsState extends SettingsData {
  setLocale: (l: Locale) => void;
  acceptDisclaimer: () => void;
  completeOnboarding: () => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setLocale: (locale) => set({ locale }),
      acceptDisclaimer: () => set({ disclaimerAccepted: true }),
      completeOnboarding: () => set({ onboardingComplete: true }),
    }),
    {
      name: SETTINGS_KEY,
      storage: rawJsonStorage<SettingsData>(),
      partialize: (s): SettingsData => sanitizeSettings(s),
      merge: (persisted, current) => ({ ...current, ...sanitizeSettings(persisted) }),
    },
  ),
);
