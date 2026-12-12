#!/usr/bin/env node
/**
 * Exports the Flutter app's `S._strings` map (lib/core/l10n/strings.dart) to
 * messages/en.json + messages/tr.json, keeping key names identical so both
 * platforms share copy (guideline §12).
 *
 * The Dart file is only READ. Usage:
 *   node scripts/export-l10n.mjs [path/to/strings.dart]
 * Default source: ../auraglowup/lib/core/l10n/strings.dart
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = resolve(process.argv[2] ?? resolve(root, '../auraglowup/lib/core/l10n/strings.dart'));
const LOCALES = ['en', 'tr'];

/** Tokenize the subset of Dart we need: string literals, braces, colons, commas. */
export function tokenize(text) {
  const tokens = [];
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && text[i + 1] === '*') {
      i = text.indexOf('*/', i + 2) + 2;
      continue;
    }
    if (c === "'" || c === '"') {
      let value = '';
      i++;
      while (text[i] !== c) {
        if (i >= text.length) throw new Error('Unterminated string literal');
        if (text[i] === '\\') {
          const n = text[i + 1];
          value += n === 'n' ? '\n' : n === 't' ? '\t' : n;
          i += 2;
          continue;
        }
        if (text[i] === '$') throw new Error(`Dart interpolation not supported near: ${text.slice(i, i + 30)}`);
        value += text[i++];
      }
      i++;
      // Dart joins adjacent string literals.
      const prev = tokens[tokens.length - 1];
      if (prev && prev.type === 'str') prev.value += value;
      else tokens.push({ type: 'str', value });
      continue;
    }
    if ('{}:,'.includes(c)) tokens.push({ type: c });
    i++;
  }
  return tokens;
}

/** Parse `{ 'key': { 'en': '...', 'tr': '...' }, ... }` from the token stream. */
export function parseStringsMap(tokens) {
  let p = 0;
  const expect = (t) => {
    if (tokens[p]?.type !== t) throw new Error(`Expected ${t} at token ${p}, got ${tokens[p]?.type}`);
    return tokens[p++];
  };
  const out = {};
  expect('{');
  while (tokens[p].type !== '}') {
    const key = expect('str').value;
    expect(':');
    expect('{');
    const entry = {};
    while (tokens[p].type !== '}') {
      const loc = expect('str').value;
      expect(':');
      entry[loc] = expect('str').value;
      if (tokens[p].type === ',') p++;
    }
    expect('}');
    if (key in out) throw new Error(`Duplicate key: ${key}`);
    out[key] = entry;
    if (tokens[p].type === ',') p++;
  }
  return out;
}

/** Replace non-ASCII homoglyphs in keys (e.g. Cyrillic "о" in obTypeCombоSub, guideline §12). */
export function normalizeKey(key) {
  const map = { о: 'o', а: 'a', е: 'e', с: 'c', р: 'p', х: 'x', і: 'i' };
  return key.replace(/[^\x00-\x7F]/g, (ch) => {
    if (!map[ch]) throw new Error(`Unmapped non-ASCII char U+${ch.charCodeAt(0).toString(16)} in key "${key}"`);
    return map[ch];
  });
}

function main() {
  const dart = readFileSync(src, 'utf8');
  const start = dart.indexOf('_strings');
  const braceStart = dart.indexOf('{', dart.indexOf('>>', start));
  const map = parseStringsMap(tokenize(dart.slice(braceStart)));

  const messages = Object.fromEntries(LOCALES.map((l) => [l, {}]));
  const renamed = [];
  const missing = [];
  for (const [rawKey, entry] of Object.entries(map)) {
    const key = normalizeKey(rawKey);
    if (key !== rawKey) renamed.push(`${JSON.stringify(rawKey)} -> ${key}`);
    if (key.includes('.')) throw new Error(`Key contains "." (breaks next-intl nesting): ${key}`);
    for (const l of LOCALES) {
      // Mirror S.tl(): fall back to English when a locale is missing.
      if (entry[l] == null) missing.push(`${key}[${l}]`);
      messages[l][key] = entry[l] ?? entry.en ?? key;
    }
  }

  mkdirSync(resolve(root, 'messages'), { recursive: true });
  for (const l of LOCALES) {
    const sorted = Object.fromEntries(Object.entries(messages[l]).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(resolve(root, `messages/${l}.json`), JSON.stringify(sorted, null, 2) + '\n');
  }
  console.log(`Exported ${Object.keys(map).length} keys for ${LOCALES.join(', ')} from ${src}`);
  if (renamed.length) console.warn(`Normalized ${renamed.length} key(s) with homoglyphs:\n  ${renamed.join('\n  ')}`);
  if (missing.length) console.warn(`Missing translations (fell back to en):\n  ${missing.join('\n  ')}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
