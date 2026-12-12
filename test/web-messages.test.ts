import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';

const read = (p: string) => JSON.parse(readFileSync(join(__dirname, '..', p), 'utf8')) as Record<string, string>;
const shared = { en: read('messages/en.json'), tr: read('messages/tr.json') };
const web = { en: read('messages/web/en.json'), tr: read('messages/web/tr.json') };

describe('web-only messages', () => {
  it('en/tr parity', () => {
    expect(Object.keys(web.tr).sort()).toEqual(Object.keys(web.en).sort());
  });
  it('never shadow keys exported from the Flutter app', () => {
    expect(Object.keys(web.en).filter((k) => k in shared.en)).toEqual([]);
  });
  it('are valid ICU', () => {
    for (const locale of ['en', 'tr'] as const) {
      const errors: string[] = [];
      const t = createTranslator({ locale, messages: web[locale], onError: (e) => errors.push(e.message) });
      for (const k of Object.keys(web[locale])) t(k, { count: 1, score: 50, max: 3, days: 7, list: 'a', price: '$1', seconds: 45, title: 'X', current: 1, total: 2, url: 'u', failed: 1, email: 'a@b.co' });
      expect(errors).toEqual([]);
    }
  });
  it('every literal key used in src exists', () => {
    const all = { ...shared.en, ...web.en };
    const src = execSync(
      `grep -rhoE "(^|[^A-Za-z0-9_.])t\\('[A-Za-z0-9_]+'" ${join(__dirname, '..', 'src')} || true`,
    ).toString();
    const keys = [
      ...new Set(
        src
          .split('\n')
          .filter(Boolean)
          .map((m) => m.replace(/^.*t\('/, '').slice(0, -1)),
      ),
    ];
    expect(keys.length).toBeGreaterThan(50);
    expect(keys.filter((k) => !(k in all))).toEqual([]);
  });
});
