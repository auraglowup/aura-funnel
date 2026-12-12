/**
 * Zod schemas for every backend response (§6). Lenient where the mobile client is
 * lenient (§6.4 parse defaults), strict on IDs and statuses.
 *
 * NOTE: catalog/style items carry an upstream `isPremium` flag meaning "this item
 * requires Pro". It is renamed to `requiresPro` here at the parse boundary so the
 * token `isPremium` never circulates in UI code (user entitlement lives only in
 * src/lib/entitlement — guideline §5, §13 #1).
 */
import { z } from 'zod';

const jobStatus = z.enum(['queued', 'validating', 'processing', 'succeeded', 'failed', 'blocked']);
const nullableString = z.string().nullable().catch(null);

export const aestheticStyleSchema = z
  .object({
    id: z.string().min(1),
    displayName: z.string().catch(''),
    shortDescription: z.string().catch(''),
    previewAsset: z.string().catch(''),
    isPremium: z.boolean().catch(false),
  })
  .transform(({ isPremium, ...rest }) => ({ ...rest, requiresPro: isPremium }));

export const aestheticStylesResponseSchema = z.object({ styles: z.array(aestheticStyleSchema) });

export const aestheticJobSchema = z.object({
  jobId: z.string().min(1),
  status: jobStatus,
  styleId: z.string(),
  intensity: z.enum(['subtle', 'balanced', 'bold']).nullable().catch(null),
  resultUrl: nullableString,
  originalUrl: nullableString,
  errorCode: nullableString,
  isFavorite: z.boolean().catch(false),
  createdAt: z.string(),
  completedAt: nullableString,
});

export const aestheticJobListSchema = z.object({
  jobs: z.array(aestheticJobSchema),
  total: z.number().int().nonnegative(),
  limit: z.number().int(),
  offset: z.number().int(),
});

export const startAestheticSchema = z.object({
  jobId: z.string().min(1),
  status: jobStatus,
  estimatedSeconds: z.number().optional(),
  cached: z.boolean().optional(),
});

const procedureCategory = z.enum(['surgical', 'non_surgical']);
const procedureIntensity = z.enum(['subtle', 'natural', 'defined']);

export const procedureItemSchema = z
  .object({
    id: z.string().min(1),
    category: procedureCategory,
    displayName: z.string().catch(''),
    shortDescription: z.string().catch(''),
    targetRegion: z.string().catch(''),
    intensityLevels: z.array(procedureIntensity).catch(['subtle', 'natural', 'defined']),
    isPremium: z.boolean().catch(false),
  })
  .transform(({ isPremium, ...rest }) => ({ ...rest, requiresPro: isPremium }));

export const procedureCatalogSchema = z.object({ procedures: z.array(procedureItemSchema) });

const disclaimerSchema = z.object({ key: z.string(), required: z.boolean() });

export const procedurePreviewSchema = z.object({
  previewId: z.string().min(1),
  status: jobStatus.exclude(['validating']),
  procedureIds: z.array(z.string()),
  category: z.union([procedureCategory, z.literal('')]).catch(''),
  intensity: procedureIntensity.catch('natural'),
  resultUrl: nullableString,
  originalUrl: nullableString,
  errorCode: nullableString,
  disclaimer: disclaimerSchema.optional(),
  createdAt: z.string(),
  completedAt: nullableString,
});

export const procedurePreviewListSchema = z.object({
  previews: z.array(procedurePreviewSchema),
  total: z.number().int().nonnegative(),
  limit: z.number().int(),
  offset: z.number().int(),
});

export const startProcedureSchema = z.object({
  previewId: z.string().min(1),
  status: jobStatus,
  estimatedSeconds: z.number().optional(),
  cached: z.boolean().optional(),
  disclaimer: disclaimerSchema.optional(),
});

// ── Face Harmony (§6.4) — defaults mirror face_harmony_model.dart ───────────
const int = z.number().transform(Math.trunc);

const dimensionSchema = z.object({
  id: z.string().catch(''),
  observation: z.string().catch(''),
  deviation: z.string().catch('none'),
  alignmentScore: int.catch(92),
  importance: z.string().catch('low'),
});

const recommendationSchema = z.object({
  procedureId: z.string().catch(''),
  category: procedureCategory.catch('non_surgical'),
  reason: z.string().catch(''),
  deviation: z.string().catch('mild'),
  priority: z.string().catch('primary'),
  relevanceScore: int.catch(50),
  importance: z.string().catch('low'),
});

const notRecommendedSchema = z.object({
  procedureId: z.string().catch(''),
  reason: z.string().catch(''),
});

/** Like the Dart `whereType` + `as List? ?? []` parsing: drop non-objects, never throw. */
const lenientList = <T extends z.ZodTypeAny>(item: T) =>
  z
    .array(z.unknown())
    .catch([])
    .transform((xs) => xs.filter((x) => typeof x === 'object' && x !== null).map((x) => item.parse(x) as z.output<T>));

export const faceHarmonyResultSchema = z.object({
  status: z.string().catch('limited'),
  quality: z
    .object({
      observation: z.string().catch(''),
      issues: z
        .array(z.unknown())
        .catch([])
        .transform((xs) => xs.filter((x): x is string => typeof x === 'string')),
    })
    .catch({ observation: '', issues: [] }),
  dimensions: lenientList(dimensionSchema),
  recommendations: lenientList(recommendationSchema),
  not_recommended: lenientList(notRecommendedSchema),
  disclaimer: z.string().catch(''),
});

export const creditsSchema = z.object({ credits: z.number().int().nonnegative().catch(0) });

export const okSchema = z.object({ ok: z.literal(true) });
export const favoriteSchema = z.object({ ok: z.literal(true), isFavorite: z.boolean() });
