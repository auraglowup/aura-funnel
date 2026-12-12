import { describe, expect, it } from 'vitest';
import { keysToRemove } from './app-data';

const keys = ['aura_settings_v1', 'aura_onboarding_profile_v1', 'habits_tasks_v1', 'habits_day_2026-03-15', 'aura_attribution_v1', 'aura_job_lock_v1', 'other'];

describe('app data', () => {
  it('clear keeps settings, attribution and the job lock', () => {
    expect(keysToRemove(keys, 'clear')).toEqual(['aura_onboarding_profile_v1', 'habits_tasks_v1', 'habits_day_2026-03-15', 'other']);
  });
  it('reset also removes settings', () => {
    expect(keysToRemove(keys, 'reset')).toEqual(['aura_settings_v1', 'aura_onboarding_profile_v1', 'habits_tasks_v1', 'habits_day_2026-03-15', 'other']);
  });
});
