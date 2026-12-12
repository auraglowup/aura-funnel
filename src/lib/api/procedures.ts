import { request } from './client';
import {
  okSchema,
  procedureCatalogSchema,
  procedurePreviewListSchema,
  procedurePreviewSchema,
  startProcedureSchema,
} from './schemas';
import type { ProcedureCategory, ProcedureIntensity } from './types';

const enc = encodeURIComponent;

export const proceduresApi = {
  catalog: (category: ProcedureCategory) =>
    request(`/procedures/catalog?category=${enc(category)}`, procedureCatalogSchema),

  start: (input: {
    requestId: string;
    procedureIds: string[];
    imageBase64: string;
    intensity: ProcedureIntensity;
    ownershipConfirmed: true;
  }) =>
    request('/procedures/previews', startProcedureSchema, {
      method: 'POST',
      json: { ...input, imageMime: 'image/jpeg' },
    }),

  preview: (previewId: string, signal?: AbortSignal) =>
    request(`/procedures/previews/${enc(previewId)}`, procedurePreviewSchema, { signal }),

  list: ({
    category,
    limit = 50,
    offset = 0,
  }: { category?: ProcedureCategory; limit?: number; offset?: number } = {}) => {
    const q = new URLSearchParams({ limit: String(limit), offset: String(offset) });
    if (category) q.set('category', category);
    return request(`/procedures/previews?${q}`, procedurePreviewListSchema);
  },

  remove: (previewId: string) => request(`/procedures/previews/${enc(previewId)}`, okSchema, { method: 'DELETE' }),
};
