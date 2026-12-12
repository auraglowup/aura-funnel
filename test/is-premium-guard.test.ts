/**
 * Guard for guideline §13 #1: the token `isPremium` (user premium state) may only
 * appear in the entitlement module and at the API parse boundary where catalog
 * items' flag is renamed to `requiresPro`.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..');
const ALLOWED = [/^src\/lib\/entitlement\//, /^src\/lib\/api\/schemas\.ts$/];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe('isPremium containment', () => {
  it('appears only in src/lib/entitlement/** and the schema boundary', () => {
    const offenders = walk(join(ROOT, 'src'))
      .filter((p) => /\.(ts|tsx)$/.test(p) && !/\.test\.tsx?$/.test(p))
      .map((p) => relative(ROOT, p))
      .filter((rel) => !ALLOWED.some((re) => re.test(rel)))
      .filter((rel) => /is_?premium/i.test(readFileSync(join(ROOT, rel), 'utf8')));
    expect(offenders).toEqual([]);
  });
});
