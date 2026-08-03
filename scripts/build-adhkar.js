/*
 * يبني ملف بيانات الأذكار من الموقع الرسمي لكتاب «حصن المسلم»
 * للشيخ سعيد بن علي بن وهف القحطاني — hisnmuslim.com
 *
 * النص يُنقل كما ورد من المصدر. التعديل الوحيد المسموح هنا تنسيقي بحت:
 * تطبيع المسافات، وتحويل قوسَي الحديث (( )) إلى «» — لا يُمسّ حرف ولا تشكيل.
 *
 * التشغيل: node scripts/build-adhkar.js
 */

const fs = require('fs');
const path = require('path');

const INDEX_URL = 'https://www.hisnmuslim.com/api/ar/husn_ar.json';
const CHAPTER_URL = (id) => `https://www.hisnmuslim.com/api/ar/${id}.json`;
const DEST = path.join(__dirname, '..', 'assets', 'data', 'adhkar.json');

/** تصنيف الأبواب في مجموعات يسهل تصفّحها */
const CATEGORIES = [
  { key: 'daily', name: 'الصباح والمساء', chapters: [27] },
  { key: 'sleep', name: 'النوم والاستيقاظ', chapters: [28, 29, 30, 31, 1] },
  {
    key: 'prayer',
    name: 'الصلاة والمسجد',
    chapters: [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 32, 33],
  },
  { key: 'home', name: 'المنزل والوضوء واللباس', chapters: [8, 9, 10, 11, 2, 3, 4, 5, 6, 7] },
  {
    key: 'distress',
    name: 'الهمّ والكرب والاستغفار',
    chapters: [34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 92, 129],
  },
  { key: 'food', name: 'الطعام والشراب والصيام', chapters: [68, 69, 70, 71, 72, 73, 74, 75, 76] },
  { key: 'travel', name: 'السفر والركوب', chapters: [95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105] },
  { key: 'hajj', name: 'الحج والعمرة', chapters: [115, 116, 117, 118, 119, 120, 121] },
  { key: 'sick', name: 'المرض والموت', chapters: [49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60] },
  { key: 'nature', name: 'المطر والريح والهلال', chapters: [61, 62, 63, 64, 65, 66, 67] },
  {
    key: 'social',
    name: 'آداب وأذكار متفرقة',
    chapters: [47, 48, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 93, 94,
      106, 107, 108, 109, 110, 111, 112, 113, 114, 122, 123, 124, 125, 126, 127, 128, 130, 131, 132],
  },
];

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`فشل الجلب ${url}: ${res.status}`);
  return res.json();
}

/** تنسيق فقط: مسافات وأقواس الحديث. لا مساس بالحروف ولا التشكيل. */
function tidy(text) {
  return String(text)
    .replace(/ /g, ' ')
    .replace(/\(\(/g, '«')
    .replace(/\)\)/g, '»')
    .replace(/[ \t]+/g, ' ')
    .replace(/ ([،.:؛؟!])/g, '$1')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}

async function main() {
  console.log('جلب الفهرس...');
  const index = await fetchJson(INDEX_URL);
  const chapters = index['العربية'];
  if (!Array.isArray(chapters)) throw new Error('صيغة الفهرس غير متوقّعة');
  console.log(`عدد الأبواب في المصدر: ${chapters.length}`);

  const titleById = new Map(chapters.map((c) => [c.ID, tidy(c.TITLE)]));

  // نجلب على دفعات صغيرة حتى لا نُثقل الخادم
  const results = new Map();
  const ids = chapters.map((c) => c.ID);
  const BATCH = 8;

  for (let i = 0; i < ids.length; i += BATCH) {
    const slice = ids.slice(i, i + BATCH);
    const fetched = await Promise.all(
      slice.map(async (id) => {
        try {
          const data = await fetchJson(CHAPTER_URL(id));
          const key = Object.keys(data)[0];
          return { id, items: data[key] };
        } catch (e) {
          console.log(`  ! تعذّر جلب الباب ${id}: ${e.message}`);
          return { id, items: null };
        }
      }),
    );
    for (const r of fetched) results.set(r.id, r.items);
    process.stdout.write(`\rجُلب ${Math.min(i + BATCH, ids.length)}/${ids.length} باباً`);
  }
  console.log('');

  // ── بناء البنية النهائية
  const categories = [];
  const seenChapters = new Set();
  let totalItems = 0;

  for (const cat of CATEGORIES) {
    const built = [];

    for (const id of cat.chapters) {
      const items = results.get(id);
      if (!items || !Array.isArray(items) || items.length === 0) {
        console.log(`  ! الباب ${id} فارغ — تُخطّي`);
        continue;
      }
      seenChapters.add(id);

      const entries = items
        .map((it) => {
          const text = tidy(it.ARABIC_TEXT ?? '');
          if (!text) return null;
          const repeat = Number(it.REPEAT) > 0 ? Number(it.REPEAT) : 1;
          return { id: it.ID, text, repeat };
        })
        .filter(Boolean);

      if (entries.length === 0) continue;
      totalItems += entries.length;

      built.push({ id, title: titleById.get(id) ?? String(id), entries });
    }

    categories.push({ key: cat.key, name: cat.name, chapters: built });
  }

  // ── فحوص سلامة
  const assert = (label, ok) => {
    console.log((ok ? '✓' : '✗') + ' ' + label);
    if (!ok) throw new Error('فشل الفحص: ' + label);
  };

  const missing = ids.filter((id) => !seenChapters.has(id));
  if (missing.length) console.log('  أبواب غير مصنّفة:', missing.join(', '));

  assert('كل الأبواب مصنّفة', missing.length === 0);
  assert('لا تصنيف فارغ', categories.every((c) => c.chapters.length > 0));
  assert('لا نصّ فارغ', categories.every((c) =>
    c.chapters.every((ch) => ch.entries.every((e) => e.text.length > 0))));
  assert('كل التكرارات موجبة', categories.every((c) =>
    c.chapters.every((ch) => ch.entries.every((e) => Number.isInteger(e.repeat) && e.repeat >= 1))));
  assert('باب الصباح والمساء موجود وفيه أذكار',
    categories[0].chapters.length === 1 && categories[0].chapters[0].entries.length > 10);
  assert('لا أقواس مزدوجة متبقّية', categories.every((c) =>
    c.chapters.every((ch) => ch.entries.every((e) => !e.text.includes('((')))));

  const out = {
    source: 'حصن المسلم — سعيد بن علي بن وهف القحطاني (hisnmuslim.com)',
    categories,
  };

  fs.mkdirSync(path.dirname(DEST), { recursive: true });
  fs.writeFileSync(DEST, JSON.stringify(out), 'utf8');

  console.log(`\nالأبواب: ${seenChapters.size} · الأذكار: ${totalItems}`);
  console.log(`كُتب: ${DEST}`);
  console.log(`الحجم: ${(fs.statSync(DEST).size / 1024).toFixed(0)} KB`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
