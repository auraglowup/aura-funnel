import { describe, expect, it } from 'vitest';
import { DECISIONS, decidedValue, maxProceduresPerPreview, pendingDecisions, type Decision } from './pending-decisions';

describe('pending decisions', () => {
  it('max procedures uses the strictest candidate while pending, flagged provisional', () => {
    const pending: Decision<number> = { status: 'pending', question: '', candidates: [6, 3], source: '' };
    expect(maxProceduresPerPreview(pending)).toEqual({ value: 3, provisional: true });
  });

  it('a decided value wins and is not provisional', () => {
    const decided: Decision<number> = { status: 'decided', value: 6, decidedAt: '2026-12-04' };
    expect(maxProceduresPerPreview(decided)).toEqual({ value: 6, provisional: false });
    expect(decidedValue(decided)).toBe(6);
  });

  it('pending entries never expose a value', () => {
    for (const d of Object.values(DECISIONS)) {
      if (d.status === 'pending') {
        expect(decidedValue(d as Decision<unknown>)).toBeUndefined();
        expect(d).not.toHaveProperty('value');
      }
    }
  });

  it('lists open questions with a source reference', () => {
    for (const p of pendingDecisions()) {
      expect(p.question.length).toBeGreaterThan(10);
      expect(p.source.length).toBeGreaterThan(0);
    }
  });
});
