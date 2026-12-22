/** Backend contract types (guideline §6). Runtime shapes come from ./schemas. */
import type { z } from 'zod';
import type {
  aestheticJobSchema,
  aestheticStyleSchema,
  faceHarmonyResultSchema,
  procedureItemSchema,
  procedurePreviewSchema,
} from './schemas';

export type { Locale } from '@/config/app';

export const JOB_STATUSES = ['queued', 'validating', 'processing', 'succeeded', 'failed', 'blocked'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];
export const TERMINAL_STATUSES: readonly JobStatus[] = ['succeeded', 'failed', 'blocked'];

export const isTerminalStatus = (s: string): boolean => (TERMINAL_STATUSES as readonly string[]).includes(s);

export const ERROR_CODES = [
  // selfie validation (422)
  'NO_FACE',
  'MULTIPLE_FACES',
  'FACE_NOT_VISIBLE',
  'TOO_BLURRY',
  'POOR_LIGHTING',
  'OBSTRUCTED',
  'HEAVY_FILTER',
  'INAPPROPRIATE_CONTENT',
  'MINOR_DETECTED',
  // procedure request (400/403)
  'OWNERSHIP_REQUIRED',
  'TOO_MANY_PROCEDURES',
  'MIXED_CATEGORIES',
  'AGE_RESTRICTED',
  'PUBLIC_FIGURE',
  // throttling / billing / transient
  'CONCURRENT_LIMIT',
  'CREDIT_REQUIRED',
  'PRO_REQUIRED_MULTI',
  'MODERATION_FETCH_ERROR',
  'OUTPUT_MODERATION',
  'MODEL_BUSY',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export interface ApiErrorBody {
  error?: string;
  code?: string;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string | undefined,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export type AestheticIntensity = 'subtle' | 'balanced' | 'bold';
export type ProcedureCategory = 'surgical' | 'non_surgical';
export type ProcedureIntensity = 'subtle' | 'natural' | 'defined';
export const DEFAULT_PROCEDURE_INTENSITY: ProcedureIntensity = 'natural';

export type DimensionId =
  'vertical_thirds' | 'horizontal_fifths' | 'lower_face' | 'nose_chin' | 'eyes' | 'symmetry' | 'skin';

export type AestheticStyle = z.infer<typeof aestheticStyleSchema>;
export type AestheticJob = z.infer<typeof aestheticJobSchema>;
export type ProcedureItem = z.infer<typeof procedureItemSchema>;
export type ProcedurePreview = z.infer<typeof procedurePreviewSchema>;
export type FaceHarmonyResult = z.infer<typeof faceHarmonyResultSchema>;

/** Start-job responses: 202 queued, or 200 cached. */
export interface StartAestheticResponse {
  jobId: string;
  status: JobStatus;
  estimatedSeconds?: number;
  cached?: boolean;
}
export interface StartProcedureResponse {
  previewId: string;
  status: JobStatus;
  estimatedSeconds?: number;
  cached?: boolean;
  disclaimer?: { key: string; required: boolean };
}
