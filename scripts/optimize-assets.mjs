#!/usr/bin/env node
/**
 * Copies the brand assets listed in guideline §11 from the Flutter project into
 * public/assets as resized WebP (next/image then serves AVIF/WebP on demand).
 * The Flutter project is only READ.
 *
 *   node scripts/optimize-assets.mjs [path/to/auraglowup/assets]
 */
import { copyFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const srcRoot = resolve(process.argv[2] ?? resolve(root, '../auraglowup/assets'));
const outRoot = resolve(root, 'public/assets');

const MAX_EDGE = 1600;
const QUALITY = 80;

/** Files/dirs from §11 "Assets to copy" (logos are not part of the consumer web app). */
const INCLUDE = [
  'aura-plus-icon.png',
  'aura-plus.png',
  'cards',
  'images/guide_good_1.png',
  'images/guide_good_2.png',
  'images/guide_good_3.png',
  'images/guide_bad_1.png',
  'images/guide_bad_2.png',
  'images/guide_bad_3.png',
  'images/girl_first.png',
  'images/girl_second.png',
  'images/kiss_revised.png',
  'images/kiss.svg',
  'sounds/kiss.wav',
];

function expand(entry) {
  const p = join(srcRoot, entry);
  if (statSync(p).isDirectory())
    return readdirSync(p)
      .filter((f) => !f.startsWith('.'))
      .map((f) => join(p, f));
  return [p];
}

let inBytes = 0;
let outBytes = 0;
for (const file of INCLUDE.flatMap(expand)) {
  const rel = relative(srcRoot, file);
  const ext = extname(file).toLowerCase();
  inBytes += statSync(file).size;
  if (['.png', '.jpg', '.jpeg'].includes(ext)) {
    const out = join(outRoot, dirname(rel), `${basename(rel, ext)}.webp`);
    mkdirSync(dirname(out), { recursive: true });
    const info = await sharp(file)
      .rotate()
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: QUALITY, alphaQuality: 90 })
      .toFile(out);
    outBytes += info.size;
  } else {
    const out = join(outRoot, rel);
    mkdirSync(dirname(out), { recursive: true });
    copyFileSync(file, out);
    outBytes += statSync(out).size;
  }
}
const mb = (b) => (b / 1024 / 1024).toFixed(1);
console.log(`Assets: ${mb(inBytes)} MB -> ${mb(outBytes)} MB in ${relative(root, outRoot)}`);
