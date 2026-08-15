/*
 * توليد أيقونات PWA من أيقونة التطبيق.
 *
 * يُشغَّل يدوياً عند تغيّر الأيقونة فقط، والمخرجات تُحفظ في المستودع —
 * فلا يحتاج البناء على Amplify أدوات معالجة صور.
 *
 * التشغيل: node scripts/build-pwa-icons.mjs
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  compositeImagesAsync,
  generateImageAsync,
  generateImageBackgroundAsync,
} from '@expo/image-utils';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.join(ROOT, 'assets', 'icon.png');
const OUT_DIR = path.join(ROOT, 'public', 'icons');

/** خلفية الأيقونة — نفس backdrop الليلي في نظام التصميم */
const BACKGROUND = '#0B0B0D';

/**
 * نسبة الشكل داخل الأيقونة القابلة للقصّ.
 *
 * أندرويد يقتطع الحوافّ بأشكال مختلفة (دائرة، مربّع مستدير، معيّن)،
 * والمضمون منها هو الدائرة الداخلية بقطر ٨٠٪ من الضلع. فنرسم الشكل
 * ضمن هذه النسبة ونترك الباقي خلفيةً صافية.
 */
const MASKABLE_RATIO = 0.78;

await fs.mkdir(OUT_DIR, { recursive: true });

/** يولّد أيقونة مربّعة بسيطة بالحجم المطلوب */
async function square(name, size) {
  const { source } = await generateImageAsync(
    { projectRoot: ROOT, cacheType: 'pwa-icons' },
    {
      src: SOURCE,
      name,
      width: size,
      height: size,
      resizeMode: 'contain',
      backgroundColor: BACKGROUND,
    },
  );

  await fs.writeFile(path.join(OUT_DIR, name), source);
  console.log(`✓ ${name} — ${size}×${size}`);
}

/** يولّد أيقونة قابلة للقصّ: الشكل مصغَّر داخل خلفية بالحجم الكامل */
async function maskable(name, size) {
  const inner = Math.round(size * MASKABLE_RATIO);
  const offset = Math.round((size - inner) / 2);

  const { source: foreground } = await generateImageAsync(
    { projectRoot: ROOT, cacheType: 'pwa-icons' },
    {
      src: SOURCE,
      name: `maskable-inner-${inner}.png`,
      width: inner,
      height: inner,
      resizeMode: 'contain',
      backgroundColor: BACKGROUND,
    },
  );

  const background = await generateImageBackgroundAsync({
    width: size,
    height: size,
    backgroundColor: BACKGROUND,
    resizeMode: 'cover',
  });

  const composed = await compositeImagesAsync({
    foreground,
    background,
    x: offset,
    y: offset,
  });

  await fs.writeFile(path.join(OUT_DIR, name), composed);
  console.log(`✓ ${name} — ${size}×${size} (الشكل ${inner}px بهامش ${offset}px)`);
}

await square('icon-192.png', 192);
await square('icon-512.png', 512);
await maskable('icon-maskable-512.png', 512);

console.log(`\nالمخرجات في ${path.relative(ROOT, OUT_DIR)}`);
