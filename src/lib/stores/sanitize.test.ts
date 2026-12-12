import { describe, expect, it } from 'vitest';
import { EMPTY_PROFILE } from '@/features/onboarding/profile';
import { sanitizeProfile } from './onboarding';
import { DEFAULT_SETTINGS, sanitizeSettings } from './settings';

describe('sanitizeSettings (aura_settings_v1)', () => {
  it('drops the mobile premium flag and unknown fields — entitlement never comes from storage', () => {
    const s = sanitizeSettings({ locale: 'tr', onboardingComplete: true, isPremium: true, hacked: 1 });
    expect(s).toEqual({ ...DEFAULT_SETTINGS, locale: 'tr', onboardingComplete: true });
    expect(s).not.toHaveProperty('isPremium');
  });
  it('tolerates garbage', () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings({ locale: 'de', disclaimerAccepted: 'yes' })).toEqual(DEFAULT_SETTINGS);
  });
});

describe('sanitizeProfile (aura_onboarding_profile_v1)', () => {
  it('accepts a mobile-shaped profile and drops selfieLocalPath', () => {
    const p = sanitizeProfile({
      ageRange: '18–24',
      skinTone: 'deep',
      skinType: 'dry',
      category: 'nonsurgical',
      procedures: ['botox', 'rhinoplasty'],
      goal: 'curious',
      selfieLocalPath: '/var/mobile/x.jpg',
      faceHarmonyPicks: ['lip_filler', 'nose_reshaping', 'lip_filler'],
      resumeStep: 'faceHarmony', // old mobile step name → not a quiz step → dropped
      completed: false,
      answers: { experience: 'never', priority: ['natural', 'hack'], isPremium: 'yes' },
      angle: 'nose',
    });
    expect(p).toEqual({
      ...EMPTY_PROFILE,
      ageRange: '18–24',
      skinTone: 'deep',
      skinType: 'dry',
      category: 'nonsurgical',
      procedures: ['botox'], // not in this category's tags → dropped
      goal: 'curious',
      faceHarmonyPicks: ['lip_filler'], // only catalog IDs, deduped
      answers: { experience: 'never', priority: ['natural'] }, // unknown fields/values dropped
      angle: 'nose',
    });
  });
  it('rejects bad enum values (e.g. hyphen instead of en-dash)', () => {
    expect(sanitizeProfile({ ageRange: '18-24', resumeStep: 'hacker', angle: 'evil', answers: 'x' })).toEqual(EMPTY_PROFILE);
  });
});
