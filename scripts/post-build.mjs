/*
 * ما بعد `expo export` — يختم عامل الخدمة ببصمة هذا البناء.
 *
 * اسم المخزن في sw.js يحمل البصمة، فكل نشر يبني مخزناً جديداً ويحذف
 * ما قبله. بدون ذلك يبقى المستخدم على واجهة قديمة إلى الأبد.
 *
 * البصمة مشتقّة من أسماء ملفات البناء نفسها (وهي تحمل هاش المحتوى)،
 * فبناءان بنفس الكود ينتجان نفس البصمة ولا يبطلان مخزن المستخدم بلا داعٍ.
 */

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

/** يجمع مسارات كل الملفات داخل مجلد، بمسارات نسبية مرتّبة */
async function listFiles(dir, base = dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await listFiles(full, base)));
    else files.push(path.relative(base, full).replace(/\\/g, '/'));
  }

  return files.sort();
}

const swPath = path.join(DIST, 'sw.js');

let sw;
try {
  sw = await fs.readFile(swPath, 'utf8');
} catch {
  console.error('✗ لم يُنسخ sw.js إلى dist — تأكّد أن مجلد public موجود.');
  process.exit(1);
}

const files = await listFiles(DIST);
const buildId = crypto.createHash('sha1').update(files.join('\n')).digest('hex').slice(0, 12);

const ASSETS_ANCHOR = 'const BUILD_ASSETS = [];';

if (!sw.includes('__BUILD_ID__') || !sw.includes(ASSETS_ANCHOR)) {
  console.error('✗ مواضع الحقن ناقصة في sw.js.');
  process.exit(1);
}

/**
 * الأصول التي يلزم تخزينها ليعمل التطبيق دون إنترنت.
 *
 * الحزمة أوّلاً — بدونها لا يُقلع شيء. ثم الخطوط التي يحمّلها التطبيق
 * فعلاً؛ بقيّة أوزان الخطوط تُترك للتخزين الكسول لئلّا ننتفخ بلا داعٍ.
 */
const USED_FONTS = [
  'Tajawal_400Regular',
  'Tajawal_500Medium',
  'Tajawal_700Bold',
  'Amiri_400Regular',
  'Amiri_700Bold',
];

const assets = files
  .filter((f) => {
    if (f.startsWith('_expo/') && f.endsWith('.js')) return true;
    if (f.endsWith('.ttf')) return USED_FONTS.some((name) => f.includes(name));
    return f === 'favicon.ico' || f.startsWith('icons/');
  })
  .map((f) => `/${f}`);

const stamped = sw
  .replace('__BUILD_ID__', buildId)
  .replace(ASSETS_ANCHOR, `const BUILD_ASSETS = ${JSON.stringify(assets, null, 2)};`);

// لا يبقى موضع حقن غير مستبدل ولا قائمة فارغة تمرّ بصمت
if (stamped.includes('__BUILD_ID__') || stamped.includes(ASSETS_ANCHOR)) {
  console.error('✗ فشل الحقن في sw.js.');
  process.exit(1);
}

await fs.writeFile(swPath, stamped, 'utf8');

// نتحقّق أن ما يحتاجه التطبيق للعمل دون إنترنت وصل فعلاً
const required = ['index.html', 'manifest.webmanifest', 'offline.html', 'sw.js'];
const missing = required.filter((f) => !files.includes(f));

if (missing.length) {
  console.error(`✗ ملفات ناقصة في dist: ${missing.join('، ')}`);
  process.exit(1);
}

const bundles = assets.filter((f) => f.endsWith('.js'));

if (bundles.length === 0) {
  console.error('✗ لم تُعثر على حزمة جافاسكربت — لن يعمل التطبيق دون إنترنت.');
  process.exit(1);
}

console.log(`✓ بصمة البناء: ${buildId}`);
console.log(`✓ ${files.length} ملفاً في dist، منها ${bundles.length} حزمة جافاسكربت`);
console.log(`✓ ${assets.length + 4} أصلاً مخزَّناً مسبقاً للعمل دون إنترنت`);
