import { describe, expect, it } from 'vitest';
import {
  aestheticStylesResponseSchema,
  faceHarmonyResultSchema,
  procedureCatalogSchema,
  procedurePreviewSchema,
} from './schemas';

describe('faceHarmonyResultSchema — mobile parse defaults (§6.4)', () => {
  it('fills every missing field like face_harmony_model.dart', () => {
    const r = faceHarmonyResultSchema.parse({
      dimensions: [{ id: 'eyes' }],
      recommendations: [{ procedureId: 'lip_filler' }],
      not_recommended: [{ procedureId: 'facelift' }],
    });
    expect(r.status).toBe('limited');
    expect(r.quality).toEqual({ observation: '', issues: [] });
    expect(r.dimensions[0]).toEqual({
      id: 'eyes',
      observation: '',
      deviation: 'none',
      alignmentScore: 92,
      importance: 'low',
    });
    expect(r.recommendations[0]).toMatchObject({
      category: 'non_surgical',
      deviation: 'mild',
      priority: 'primary',
      relevanceScore: 50,
      importance: 'low',
    });
    expect(r.not_recommended[0]).toEqual({ procedureId: 'facelift', reason: '' });
    expect(r.disclaimer).toBe('');
  });

  it('never throws on garbage and truncates scores to ints', () => {
    const r = faceHarmonyResultSchema.parse({
      status: 7,
      quality: 'x',
      dimensions: [null, 'x', { id: 'skin', alignmentScore: 81.9 }],
      recommendations: 'nope',
    });
    expect(r.status).toBe('limited');
    expect(r.dimensions).toHaveLength(1);
    expect(r.dimensions[0].alignmentScore).toBe(81);
    expect(r.recommendations).toEqual([]);
  });

  it('keeps quality issues that are strings only', () => {
    const r = faceHarmonyResultSchema.parse({ quality: { observation: 'ok', issues: ['dim', 3, null] } });
    expect(r.quality.issues).toEqual(['dim']);
  });
});

describe('catalog items rename upstream isPremium → requiresPro', () => {
  it('aesthetic styles', () => {
    const r = aestheticStylesResponseSchema.parse({
      styles: [{ id: 'kpop', displayName: 'K-Pop', shortDescription: '', previewAsset: '', isPremium: true }],
    });
    expect(r.styles[0].requiresPro).toBe(true);
    expect(r.styles[0]).not.toHaveProperty('isPremium');
  });

  it('procedure catalog', () => {
    const r = procedureCatalogSchema.parse({
      procedures: [{ id: 'rhinoplasty', category: 'surgical', displayName: 'Rhinoplasty' }],
    });
    expect(r.procedures[0]).toMatchObject({
      id: 'rhinoplasty',
      requiresPro: false,
      intensityLevels: ['subtle', 'natural', 'defined'],
    });
    expect(r.procedures[0]).not.toHaveProperty('isPremium');
  });
});

describe('procedurePreviewSchema', () => {
  const base = {
    previewId: 'p1',
    procedureIds: ['rhinoplasty'],
    category: 'surgical',
    intensity: 'natural',
    resultUrl: null,
    originalUrl: null,
    errorCode: null,
    createdAt: '2026-01-01T00:00:00Z',
    completedAt: null,
  };
  it('accepts a queued preview with disclaimer', () => {
    const r = procedurePreviewSchema.parse({
      ...base,
      status: 'queued',
      disclaimer: { key: 'disclaimer.procedurePreview', required: true },
    });
    expect(r.disclaimer?.required).toBe(true);
  });
  it('rejects unknown statuses (and "validating", which previews never use)', () => {
    expect(procedurePreviewSchema.safeParse({ ...base, status: 'validating' }).success).toBe(false);
    expect(procedurePreviewSchema.safeParse({ ...base, status: 'done' }).success).toBe(false);
  });
});
