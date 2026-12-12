import { request } from './client';
import { creditsSchema } from './schemas';

export const creditsApi = {
  /** Premium status is resolved by the BFF, never sent from here (§5). */
  get: () => request('/credits', creditsSchema),
};
