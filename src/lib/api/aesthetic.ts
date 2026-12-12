import { request } from './client';
import {
  aestheticJobListSchema,
  aestheticJobSchema,
  aestheticStylesResponseSchema,
  favoriteSchema,
  okSchema,
  startAestheticSchema,
} from './schemas';
import type { AestheticIntensity } from './types';

const enc = encodeURIComponent;

export const aestheticApi = {
  styles: (init?: RequestInit) => request('/aesthetic/styles', aestheticStylesResponseSchema, { ...init }),

  start: (input: { requestId: string; styleId: string; imageBase64: string; intensity?: AestheticIntensity }) =>
    request('/aesthetic/generations', startAestheticSchema, {
      method: 'POST',
      json: { ...input, imageMime: 'image/jpeg' },
    }),

  job: (jobId: string, signal?: AbortSignal) =>
    request(`/aesthetic/generations/${enc(jobId)}`, aestheticJobSchema, { signal }),

  list: ({ styleId, limit = 50, offset = 0 }: { styleId?: string; limit?: number; offset?: number } = {}) => {
    const q = new URLSearchParams({ limit: String(limit), offset: String(offset) });
    if (styleId) q.set('styleId', styleId);
    return request(`/aesthetic/generations?${q}`, aestheticJobListSchema);
  },

  remove: (jobId: string) => request(`/aesthetic/generations/${enc(jobId)}`, okSchema, { method: 'DELETE' }),

  setFavorite: (jobId: string, isFavorite: boolean) =>
    request(`/aesthetic/generations/${enc(jobId)}/favorite`, favoriteSchema, {
      method: 'PATCH',
      json: { isFavorite },
    }),
};
