/**
 * الوصول إلى بيانات المصحف والأذكار والأدعية.
 *
 * التحميل كسول: ملف المصحف وحده ١٫٣ ميغابايت، فلا يُحلَّل إلا عند أول
 * استخدام فعلي — حتى لا يتأخّر إقلاع التطبيق لمن يفتحه على المواقيت فقط.
 */

export interface Surah {
  number: number;
  name: string;
  latin: string;
  place: 'مكية' | 'مدنية';
  count: number;
  /** فهرس أول آية في المصفوفة المسطّحة */
  start: number;
}

interface QuranData {
  basmala: string;
  surahs: Surah[];
  ayahs: string[];
}

interface DhikrEntry {
  id: number;
  text: string;
  repeat: number;
}

export interface DhikrChapter {
  id: number;
  title: string;
  entries: DhikrEntry[];
}

export interface DhikrCategory {
  key: string;
  name: string;
  chapters: DhikrChapter[];
}

interface AdhkarData {
  source: string;
  categories: DhikrCategory[];
}

export interface Dua {
  surah: number;
  from: number;
  to: number;
  title: string;
  surahName: string;
}

let quranCache: QuranData | null = null;
let adhkarCache: AdhkarData | null = null;
let duasCache: Dua[] | null = null;

export function getQuran(): QuranData {
  if (!quranCache) {
    // require داخل الدالة ليؤجّل Metro تحليل الملف حتى الحاجة إليه
    quranCache = require('../../assets/data/quran.json') as QuranData;
  }
  return quranCache;
}

export function getAdhkar(): AdhkarData {
  if (!adhkarCache) {
    adhkarCache = require('../../assets/data/adhkar.json') as AdhkarData;
  }
  return adhkarCache;
}

export function getDuas(): Dua[] {
  if (!duasCache) {
    duasCache = (require('../../assets/data/duas.json') as { duas: Dua[] }).duas;
  }
  return duasCache;
}

/** آيات سورة كاملة مع أرقامها */
export function surahVerses(surah: Surah): { number: number; text: string }[] {
  const { ayahs } = getQuran();
  return Array.from({ length: surah.count }, (_, i) => ({
    number: i + 1,
    text: ayahs[surah.start + i],
  }));
}

/** آيات مدى محدّد — يُستخدم لعرض الأدعية القرآنية */
export function versesInRange(
  surahNumber: number,
  from: number,
  to: number,
): { number: number; text: string }[] {
  const { surahs, ayahs } = getQuran();
  const surah = surahs.find((s) => s.number === surahNumber);
  if (!surah) return [];

  const start = Math.max(1, from);
  const end = Math.min(surah.count, to);

  return Array.from({ length: end - start + 1 }, (_, i) => ({
    number: start + i,
    text: ayahs[surah.start + start - 1 + i],
  }));
}

/** هل تُعرض البسملة قبل هذه السورة؟ الفاتحة بسملتها آية، والتوبة بلا بسملة */
export function showsBasmala(surahNumber: number): boolean {
  return surahNumber !== 1 && surahNumber !== 9;
}

/**
 * بحث في المصحف بالرسم المجرّد، فيجد المستخدم الآية ولو كتبها
 * بالإملاء المعتاد دون تشكيل.
 */
export function searchQuran(query: string, limit = 40): { surah: Surah; verse: number; text: string }[] {
  const needle = looseArabic(query);
  if (needle.length < 2) return [];

  const { surahs, ayahs } = getQuran();
  const results: { surah: Surah; verse: number; text: string }[] = [];

  for (const surah of surahs) {
    for (let i = 0; i < surah.count; i++) {
      const text = ayahs[surah.start + i];
      if (looseArabic(text).includes(needle)) {
        results.push({ surah, verse: i + 1, text });
        if (results.length >= limit) return results;
      }
    }
  }

  return results;
}

/**
 * تجريد النص للبحث: إزالة التشكيل وتوحيد صور الحروف، وإسقاط الألف
 * لأن الرسم العثماني يحذفها حيث يثبتها الإملاء المعتاد.
 */
export function looseArabic(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .replace(/[​-‏؜﻿ـ]/g, '')
    .replace(/[ۖ-ۭ]/g, '')
    .replace(/[ءٕٔ]/g, '')
    .replace(/[آأإٱا]/g, '')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, '')
    .trim();
}
