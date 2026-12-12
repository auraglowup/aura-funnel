/**
 * A/B experiments (§17 Phase 4: "A/B paywall infra").
 *
 * Variant *content* (copy, plan order, trial emphasis) is a product decision, so
 * only `control` ships. To run a test: add a variant here with a weight, render
 * it in the paywall by `variant`, and bump `id` whenever the split changes so
 * earlier exposures don't mix with the new ones.
 */
export interface ExperimentVariant {
  id: string;
  /** Relative weight; 0 = off. */
  weight: number;
}

export interface Experiment {
  /** Stable id; also the cookie suffix and the analytics value. */
  id: string;
  variants: readonly ExperimentVariant[];
}

export const EXPERIMENTS = {
  paywall: {
    id: 'paywall_v1',
    variants: [{ id: 'control', weight: 100 }],
  },
} as const satisfies Record<string, Experiment>;

export type ExperimentKey = keyof typeof EXPERIMENTS;
export const EXPERIMENT_COOKIE_PREFIX = 'aura_exp_';
export const EXPERIMENT_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 90;
