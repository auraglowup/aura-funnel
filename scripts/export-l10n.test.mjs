import { readFileSync } from 'node:fs';
import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import { normalizeKey, parseStringsMap, tokenize } from './export-l10n.mjs';

describe('Dart strings parser', () => {
  it('handles escapes, double quotes, comments and adjacent literals', () => {
    const src = `{
      // comment with 'quote'
      'a': {'en': 'Let\\'s glow!', 'tr': "Hadi 'parla'"},
      'b': {
        'en': 'one '
            'two',
        'tr': 'bir\\niki',
      },
    }`;
    expect(parseStringsMap(tokenize(src))).toEqual({
      a: { en: "Let's glow!", tr: "Hadi 'parla'" },
      b: { en: 'one two', tr: 'bir\niki' },
    });
  });

  it('rejects Dart interpolation and duplicate keys', () => {
    expect(() => tokenize("'hi $name'")).toThrow(/interpolation/);
    expect(() => parseStringsMap(tokenize("{'a': {'en': 'x'}, 'a': {'en': 'y'}}"))).toThrow(/Duplicate/);
  });

  it('normalizes the Cyrillic homoglyph in obTypeCombоSub (§12)', () => {
    expect(normalizeKey('obTypeCombоSub')).toBe('obTypeComboSub');
    expect(normalizeKey('plain')).toBe('plain');
  });
});

describe('exported messages', () => {
  const en = JSON.parse(readFileSync(new URL('../messages/en.json', import.meta.url), 'utf8'));
  const tr = JSON.parse(readFileSync(new URL('../messages/tr.json', import.meta.url), 'utf8'));

  it('en and tr have identical key sets (CI parity check, §18)', () => {
    expect(Object.keys(tr).sort()).toEqual(Object.keys(en).sort());
    expect(Object.keys(en).length).toBeGreaterThan(400);
  });

  it('all keys are ASCII', () => {
    for (const k of Object.keys(en)) expect(k).toMatch(/^[\x20-\x7E]+$/);
  });

  it('every message is valid ICU and renders with sample args', () => {
    for (const [locale, messages] of [
      ['en', en],
      ['tr', tr],
    ]) {
      const errors = [];
      const t = createTranslator({ locale, messages, onError: (e) => errors.push(e.message) });
      for (const key of Object.keys(messages)) t(key, { price: '$9.99', name: 'X', count: 1, n: 1 });
      expect(errors).toEqual([]);
    }
  });
});
