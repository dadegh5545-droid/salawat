/*
 * يبني ملف بيانات المصحف من نسخة Tanzil العثمانية (alquran.cloud).
 *
 * قرارات مقصودة:
 *  - النص يُخزَّن كما ورد من المصدر بالضبط؛ لا نمسّ حرفاً ولا تشكيلاً.
 *    التنظيف الوحيد: BOM والمسافات المكرّرة.
 *  - البسملة تُزال من أول آية في كل سورة وتُخزَّن مرة واحدة، لأن المصدر
 *    يُلحقها بنص الآية وفيها شدّة زائدة على الباء في سورتَي التين والقدر.
 *  - الفاتحة: البسملة آية مستقلة (١:١) فلا تُمسّ.
 *  - التوبة: بلا بسملة أصلاً.
 *  - النمل: البسملة داخل الآية ٣٠ لا الأولى، فلا تتأثر.
 *
 * كل الفحوص المرجعية تجري على الرسم المجرّد من التشكيل، تفادياً
 * لاختلاف ترتيب علامات التشكيل بين التسلسلات المكافئة قانونياً.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const SOURCE_URL = 'https://api.alquran.cloud/v1/quran/quran-uthmani';
/** \u0646\u0633\u062E\u0629 \u0645\u062D\u0644\u064A\u0629 \u0645\u0646 \u0627\u0644\u0627\u0633\u062A\u062C\u0627\u0628\u0629\u060C \u062A\u064F\u0639\u0627\u062F \u0643\u062A\u0627\u0628\u062A\u0647\u0627 \u0639\u0646\u062F \u0643\u0644 \u062C\u0644\u0628 \u0646\u0627\u062C\u062D */
const CACHE = path.join(__dirname, '.cache-quran-uthmani.json');

const clean = (t) =>
  t.replace(/\uFEFF/g, '').replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * \u0627\u0633\u0645 \u0627\u0644\u0633\u0648\u0631\u0629 \u0644\u0644\u0639\u0631\u0636.
 *
 * \u0627\u0644\u0645\u0635\u062F\u0631 \u064A\u0643\u062A\u0628\u0647 \u00AB\u0633\u064F\u0648\u0631\u064E\u0629\u064F \u0671\u0644\u0652\u0641\u064E\u0627\u062A\u0650\u062D\u064E\u0629\u0650\u00BB \u0628\u0627\u0644\u062A\u0634\u0643\u064A\u0644 \u0627\u0644\u0643\u0627\u0645\u0644\u060C \u0641\u064A\u0628\u0642\u0649 \u0628\u0639\u062F \u062D\u0630\u0641 \u0643\u0644\u0645\u0629
 * \u00AB\u0633\u0648\u0631\u0629\u00BB \u0645\u062C\u0631\u0648\u0631\u0627\u064B \u0648\u0645\u0634\u0643\u0651\u0644\u0627\u064B: \u00AB\u0671\u0644\u0652\u0641\u064E\u0627\u062A\u0650\u062D\u064E\u0629\u0650\u00BB. \u0627\u0644\u0641\u0647\u0631\u0633 \u064A\u062D\u062A\u0627\u062C \u00AB\u0627\u0644\u0641\u0627\u062A\u062D\u0629\u00BB\u060C \u0641\u0646\u062C\u0631\u0651\u062F\u0647
 * \u0645\u0646 \u0627\u0644\u062A\u0634\u0643\u064A\u0644 \u0648\u0623\u0644\u0641 \u0627\u0644\u0648\u0635\u0644 \u0648\u0627\u0644\u062A\u0637\u0648\u064A\u0644. \u0627\u0644\u062D\u0631\u0648\u0641 \u0646\u0641\u0633\u0647\u0627 \u0644\u0627 \u062A\u064F\u0645\u0633\u0651.
 */
function displayName(raw) {
  return (
    clean(raw)
      // NFC \u0623\u0648\u0644\u0627\u064B \u0644\u064A\u062F\u0645\u062C \u0627\u0644\u0647\u0645\u0632\u0629 \u0641\u064A \u062D\u0631\u0641\u0647\u0627: \u00AB\u0623\u00BB \u062D\u0631\u0641 \u0648\u0627\u062D\u062F \u0644\u0627 \u0623\u0644\u0641 + \u0647\u0645\u0632\u0629
      .normalize('NFC')
      .replace(/^\u0633\u064F\u0648\u0631\u064E\u0629\u064F\s+/, '')
      // \u0627\u0644\u062D\u0631\u0643\u0627\u062A \u0648\u0627\u0644\u062A\u0646\u0648\u064A\u0646 \u0648\u0627\u0644\u0634\u062F\u0629 \u0648\u0627\u0644\u0633\u0643\u0648\u0646 \u0648\u0627\u0644\u0645\u062F\u0651\u0629 \u0648\u0627\u0644\u0623\u0644\u0641 \u0627\u0644\u062E\u0646\u062C\u0631\u064A\u0629.
      // \u0645\u0633\u062A\u062B\u0646\u0649 \u0645\u0646\u0647\u0627 \u0654 \u0648 \u0655 (\u0660\u0666\u0665\u0664/\u0660\u0666\u0665\u0665) \u0639\u0645\u062F\u0627\u064B: \u062D\u0630\u0641\u0647\u0645\u0627 \u064A\u062C\u0631\u0651\u062F \u0627\u0644\u0647\u0645\u0632\u0629
      // \u0641\u062A\u0635\u064A\u0631 \u00AB\u0627\u0644\u0625\u062E\u0644\u0627\u0635\u00BB \u2192 \u00AB\u0627\u0644\u0627\u062E\u0644\u0627\u0635\u00BB \u0648\u00AB\u0627\u0644\u0645\u0627\u0626\u062F\u0629\u00BB \u2192 \u00AB\u0627\u0644\u0645\u0627\u064A\u062F\u0629\u00BB.
      .replace(/[\u064B-\u0653\u0656-\u065F\u0670]/g, '')
      .replace(/[\u06D6-\u06ED]/g, '')
      .replace(/\u0640/g, '')
      .replace(/\u0671/g, '\u0627')
      // \u0627\u0644\u0645\u0635\u062f\u0631 \u064a\u0643\u062a\u0628 \u0627\u0644\u0627\u0633\u0645 \u0645\u062c\u0631\u0648\u0631\u0627\u064b (\u00ab\u0633\u064f\u0648\u0631\u064e\u0629\u064f \u0633\u064e\u0628\u064e\u0625\u064d\u00bb)\u060c \u0641\u062a\u0623\u062a\u064a \u0627\u0644\u0647\u0645\u0632\u0629 \u0627\u0644\u0623\u062e\u064a\u0631\u0629
      // \u0645\u0643\u0633\u0648\u0631\u0629. \u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u0645\u0641\u0631\u062f \u064a\u064f\u0643\u062a\u0628 \u00ab\u0633\u0628\u0623\u00bb \u0648\u00ab\u0627\u0644\u0646\u0628\u0623\u00bb.
      .replace(/\u0625$/, '\u0623')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

/** الرسم المجرّد: بلا تشكيل ولا علامات وقف، مع توحيد صور الألف والياء */
function skeleton(t) {
  return t
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .replace(/[\u200B-\u200F\u061C\uFEFF\u0640]/g, '')
    .replace(/[\u06D6-\u06ED]/g, '')
    .replace(/[\u0621\u0654\u0655]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/\s+/g, ' ')
    .trim();
}

/** يجلب المصدر من الشبكة، ويقع على النسخة المحلية إن تعذّر الاتصال */
async function loadSource() {
  try {
    const res = await fetch(SOURCE_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    fs.writeFileSync(CACHE, JSON.stringify(json), 'utf8');
    console.log('جُلب المصدر من الشبكة');
    return json.data.surahs;
  } catch (e) {
    if (!fs.existsSync(CACHE)) {
      throw new Error(`تعذّر جلب المصدر ولا توجد نسخة محلية: ${e.message}`);
    }
    console.log(`تعذّر الجلب (${e.message}) — تُستخدم النسخة المحلية`);
    return JSON.parse(fs.readFileSync(CACHE, 'utf8')).data.surahs;
  }
}

const src = await loadSource();

const BASMALA = clean(src[0].ayahs[0].text);
const BASMALA_SKELETON = 'بسم الله الرحمن الرحيم';

if (skeleton(BASMALA) !== BASMALA_SKELETON) {
  throw new Error('البسملة المرجعية غير متوقّعة: ' + skeleton(BASMALA));
}

const surahs = [];
const ayahs = [];
let stripped = 0;
const untouched = [];

for (const s of src) {
  const start = ayahs.length;

  s.ayahs.forEach((a, i) => {
    let text = clean(a.text);

    if (i === 0 && s.number !== 1 && s.number !== 9) {
      // نحدّد طول البسملة الملحقة بالرسم المجرّد، ثم نقصّها من النص الأصلي
      // بعدد الكلمات نفسه — فلا نعتمد على مطابقة تشكيل قد تختلف.
      const words = text.split(' ');
      const firstFour = skeleton(words.slice(0, 4).join(' '));
      if (firstFour === BASMALA_SKELETON) {
        text = words.slice(4).join(' ').trim();
        stripped++;
      } else {
        untouched.push(s.number);
      }
      if (!text) throw new Error(`سورة ${s.number}: الآية الأولى فرغت بعد إزالة البسملة`);
    }

    ayahs.push(text);
  });

  surahs.push({
    number: s.number,
    name: displayName(s.name),
    latin: s.englishName,
    place: s.revelationType === 'Meccan' ? 'مكية' : 'مدنية',
    count: s.ayahs.length,
    start,
  });
}

/**
 * عدد آيات كل سورة بالعدّ الكوفي المعتمد في مصحف المدينة — مرجع مستقل
 * عن المصدر، يتحقّق من بنية المصحف كاملةً لا من مجموعها فقط.
 */
const KUFI_COUNTS = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
];

// ── فحوص سلامة صارمة
const assert = (label, ok) => {
  console.log((ok ? '✓' : '✗') + ' ' + label);
  if (!ok) throw new Error('فشل الفحص: ' + label);
};

const at = (surah, verse) => ayahs[surahs[surah - 1].start + verse - 1];

assert('عدد السور = 114', surahs.length === 114);
assert('عدد الآيات = 6236', ayahs.length === 6236);
assert('لا آية فارغة', ayahs.every((t) => t && t.length > 0));
assert('البسملة أُزيلت من 112 سورة', stripped === 112);
assert('لا سورة فاتها التجريد', untouched.length === 0);
assert('مجموع عدّادات السور = 6236', surahs.reduce((n, s) => n + s.count, 0) === 6236);
assert('الجدول المرجعي الكوفي يجمع 6236', KUFI_COUNTS.reduce((a, b) => a + b, 0) === 6236);
assert('الجدول المرجعي يغطّي 114 سورة', KUFI_COUNTS.length === 114);

const countMismatches = surahs
  .map((s, i) => ({ surah: s.number, got: s.count, expected: KUFI_COUNTS[i] }))
  .filter((r) => r.got !== r.expected);
if (countMismatches.length) console.log('  فروق:', JSON.stringify(countMismatches));
assert('عدد آيات كل سورة يطابق العدّ الكوفي', countMismatches.length === 0);
assert(
  'فهارس البداية متسقة',
  surahs.every((s, i) =>
    i === 0 ? s.start === 0 : s.start === surahs[i - 1].start + surahs[i - 1].count,
  ),
);
assert(
  'لا بسملة متبقية في أوّل أي سورة',
  surahs.every((s) => s.number === 1 || !skeleton(ayahs[s.start]).startsWith(BASMALA_SKELETON)),
);

// ── أسماء السور: يجب أن تكون مجرّدة صالحة للفهرس
assert('لا اسم سورة فارغ', surahs.every((s) => s.name.length >= 1));
assert(
  'لا تشكيل في أسماء السور',
  surahs.every((s) => !/[ً-ٰٟۖ-ۭ]/.test(s.name)),
);
assert('لا تطويل ولا ألف وصل في الأسماء', surahs.every((s) => !/[ـٱ]/.test(s.name)));
assert('لا اسم يبدأ بكلمة سورة', surahs.every((s) => !s.name.startsWith('سورة')));
assert('لا اسم سورة مكرّر', new Set(surahs.map((s) => s.name)).size === 114);
assert(
  'أسماء معروفة صحيحة',
  surahs[0].name === 'الفاتحة' &&
    surahs[1].name === 'البقرة' &&
    surahs[2].name === 'آل عمران' &&
    surahs[111].name === 'الإخلاص' &&
    surahs[113].name === 'الناس' &&
    surahs[4].name === 'المائدة' &&
    surahs[16].name === 'الإسراء' &&
    surahs[33].name === 'سبأ' &&
    surahs[77].name === 'النبأ',
);

// عيّنات مرجعية معروفة (بالرسم المجرّد)
const samples = [
  [1, 1, 'بسم الله الرحمن الرحيم'],
  [1, 7, 'صرط الذين انعمت عليهم غير المغضوب عليهم ولا الضالين'],
  [2, 1, 'الم'],
  [9, 1, 'براه من الله ورسوله الي الذين عهدتم من المشركين'],
  [112, 1, 'قل هو الله احد'],
  [112, 4, 'ولم يكن له كفوا احد'],
  [113, 1, 'قل اعوذ برب الفلق'],
  [114, 6, 'من الجنه والناس'],
  [108, 3, 'ان شانيك هو الابتر'],
  [110, 3, 'فسبح بحمد ربك واستغفره انه كان توابا'],
];
for (const [s, v, expected] of samples) {
  assert(`${s}:${v} مطابقة للمرجع`, skeleton(at(s, v)) === expected);
}

assert('النمل 27:30 تحتوي البسملة', skeleton(at(27, 30)).includes(BASMALA_SKELETON));
assert('آية الكرسي 2:255 تبدأ صحيحاً', skeleton(at(2, 255)).startsWith('الله لا اله الا هو الحي القيوم'));

const out = { basmala: BASMALA, surahs, ayahs };
const dest = 'C:/Users/DELL/Desktop/mobile-app/salawat/assets/data/quran.json';
fs.mkdirSync('C:/Users/DELL/Desktop/mobile-app/salawat/assets/data', { recursive: true });
fs.writeFileSync(dest, JSON.stringify(out), 'utf8');

console.log(`\nكُتب: ${dest}`);
console.log(`الحجم: ${(fs.statSync(dest).size / 1024).toFixed(0)} KB`);
