import { describe, expect, it } from 'vitest';
import en from '../../../messages/en.json';
import { classifyFaceHarmonyError, errorMessageKey, generationErrorAction, GENERIC_ERROR_KEY } from './errors';
import { ApiError, ERROR_CODES } from './types';

describe('generation error mapping (§6.8)', () => {
  it('CREDIT_REQUIRED opens the paywall instead of an error', () => {
    expect(generationErrorAction('CREDIT_REQUIRED')).toEqual({ kind: 'paywall' });
  });

  it.each([
    ['NO_FACE', 'aeErrNoFace'],
    ['MULTIPLE_FACES', 'aeErrMultiFace'],
    ['AGE_RESTRICTED', 'procErrRestricted'],
    ['OUTPUT_MODERATION', 'procErrModerationFetch'],
    ['MINOR_DETECTED', GENERIC_ERROR_KEY],
    ['INAPPROPRIATE_CONTENT', GENERIC_ERROR_KEY],
    ['SOMETHING_NEW', GENERIC_ERROR_KEY],
    [null, GENERIC_ERROR_KEY],
  ])('%s → %s', (code, key) => {
    expect(errorMessageKey(code)).toBe(key);
  });

  it('every mapped key exists in the exported messages', () => {
    for (const code of ERROR_CODES) expect(en).toHaveProperty(errorMessageKey(code));
  });

  it('age-related codes never produce copy that mentions age (§14.1)', () => {
    const messages = en as Record<string, string>;
    for (const code of ['AGE_RESTRICTED', 'MINOR_DETECTED']) {
      expect(messages[errorMessageKey(code)]).not.toMatch(/\bage\b|18|minor|under/i);
    }
  });

  it.each([
    ['INAPPROPRIATE_CONTENT', 'aeErrInappropriate'],
    ['MINOR_DETECTED', 'aeErrMinor'],
    ['OUTPUT_MODERATION', 'aeErrOutputMod'],
    ['NO_FACE', 'aeErrNoFace'],
  ])('aesthetic %s → %s (standalone_selfie_screen parity)', (code, key) => {
    expect(errorMessageKey(code, 'aesthetic')).toBe(key);
  });

  it('aesthetic keys exist and never mention age', () => {
    const messages = en as Record<string, string>;
    for (const code of ERROR_CODES) expect(en).toHaveProperty(errorMessageKey(code, 'aesthetic'));
    expect(messages[errorMessageKey('MINOR_DETECTED', 'aesthetic')]).not.toMatch(/\bage\b|18|minor|under/i);
  });

  it('TOO_MANY_PROCEDURES uses the configured limit, not the hardcoded 6', () => {
    expect(generationErrorAction('TOO_MANY_PROCEDURES', 'procedure', 3)).toEqual({
      kind: 'message',
      key: 'webProcErrTooMany',
      retryable: false,
      values: { max: 3 },
    });
  });

  it('moderation errors are retryable', () => {
    expect(generationErrorAction('MODERATION_FETCH_ERROR')).toMatchObject({ retryable: true });
    expect(generationErrorAction('NO_FACE')).toMatchObject({ retryable: false });
  });
});

describe('classifyFaceHarmonyError (§6.4)', () => {
  it.each([429, 502, 503, 504])('HTTP %i is busy', (status) => {
    expect(classifyFaceHarmonyError(new ApiError(status, undefined, `HTTP ${status}`))).toBe('busy');
  });
  it('MODEL_BUSY code is busy', () => {
    expect(classifyFaceHarmonyError(new ApiError(400, 'MODEL_BUSY', 'x'))).toBe('busy');
  });
  it.each(['HTTP 500 from model', 'UNAVAILABLE', 'Model is Overloaded'])('message "%s" is busy', (msg) => {
    expect(classifyFaceHarmonyError(new ApiError(400, undefined, msg))).toBe('busy');
  });
  it('timeouts and network errors are their own kinds', () => {
    expect(classifyFaceHarmonyError(new DOMException('t', 'TimeoutError'))).toBe('timeout');
    expect(classifyFaceHarmonyError(new ApiError(408, undefined, 'timed out'))).toBe('timeout');
    expect(classifyFaceHarmonyError(new TypeError('Failed to fetch'))).toBe('network');
  });
  it('anything else is failed', () => {
    expect(classifyFaceHarmonyError(new ApiError(422, 'NO_FACE', 'no face'))).toBe('failed');
    expect(classifyFaceHarmonyError('weird')).toBe('failed');
  });
});
