/**
 * Deterministic variant assignment: hash(deviceId + experiment id) → weighted
 * bucket. Same device → same variant on every visit, server and client agree,
 * and nothing about the user is sent anywhere to decide it.
 */
import { EXPERIMENT_COOKIE_PREFIX, type Experiment } from '@/config/experiments';

/** FNV-1a 32-bit. Not cryptographic; only needs to be uniform. */
export function fnv1a(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function assignVariant(exp: Experiment, seed: string): string {
  const live = exp.variants.filter((v) => v.weight > 0);
  if (live.length === 0) return 'control';
  const total = live.reduce((a, v) => a + v.weight, 0);
  let point = (fnv1a(`${exp.id}:${seed}`) / 0x1_0000_0000) * total;
  for (const v of live) {
    if (point < v.weight) return v.id;
    point -= v.weight;
  }
  return live[live.length - 1].id;
}

export const isKnownVariant = (exp: Experiment, v: string | null | undefined): v is string =>
  !!v && exp.variants.some((x) => x.id === v && x.weight > 0);

export const experimentCookie = (exp: Experiment) => `${EXPERIMENT_COOKIE_PREFIX}${exp.id}`;

/**
 * Variant for this request: QA override (non-production only, `?exp_<id>=`),
 * else a still-valid cookie, else a fresh assignment.
 */
export function resolveVariant(
  exp: Experiment,
  { seed, cookie, override, allowOverride }: { seed: string; cookie?: string; override?: string | null; allowOverride: boolean },
): { variant: string; changed: boolean } {
  if (allowOverride && isKnownVariant(exp, override)) return { variant: override, changed: override !== cookie };
  if (isKnownVariant(exp, cookie)) return { variant: cookie, changed: false };
  return { variant: assignVariant(exp, seed), changed: true };
}
