import { getQuran, searchQuran, showsBasmala, surahVerses } from '../lib/content';
import { normalizeDigits } from '../lib/datetime';

const { surahs } = getQuran();

/** نفس منطق الترشيح في فهرس السور — بالاسم أو الرقم أو اللاتيني */
function filterSurahs(query: string) {
  const q = query.trim();
  if (!q) return surahs;

  const asNumber = Number(normalizeDigits(q));
  if (Number.isInteger(asNumber) && asNumber >= 1 && asNumber <= 114) {
    const byNumber = surahs.filter((s) => s.number === asNumber);
    if (byNumber.length) return byNumber;
  }

  return surahs.filter(
    (s) => s.name.includes(q) || s.latin.toLowerCase().includes(q.toLowerCase()),
  );
}

describe('فهرس السور', () => {
  it('فيه ١١٤ سورة مرقّمة بالتتابع', () => {
    expect(surahs).toHaveLength(114);
    expect(surahs.map((s) => s.number)).toEqual(
      Array.from({ length: 114 }, (_, i) => i + 1),
    );
  });

  it('لكل سورة عدد آيات مطابق لما تحويه فعلاً', () => {
    for (const surah of surahs) {
      expect(surahVerses(surah)).toHaveLength(surah.count);
    }
  });

  it('آيات السورة مرقّمة من ١ إلى عددها', () => {
    const kahf = surahs.find((s) => s.number === 18)!;
    const verses = surahVerses(kahf);

    expect(verses[0].number).toBe(1);
    expect(verses[verses.length - 1].number).toBe(kahf.count);
  });
});

describe('البحث عن السور', () => {
  it('يجد السورة باسمها', () => {
    expect(filterSurahs('الكهف')[0].number).toBe(18);
  });

  it('يجدها برقمها اللاتيني', () => {
    const found = filterSurahs('18');
    expect(found).toHaveLength(1);
    expect(found[0].name).toBe('الكهف');
  });

  it('يجدها برقمها العربي', () => {
    const found = filterSurahs('١٨');
    expect(found).toHaveLength(1);
    expect(found[0].name).toBe('الكهف');
  });

  it('يجد أوّل سورة وآخرها بالرقم', () => {
    expect(filterSurahs('1')[0].name).toBe('الفاتحة');
    expect(filterSurahs('114')[0].name).toBe('الناس');
  });

  it('يتجاهل الأرقام خارج المدى ويرجع للبحث النصّي', () => {
    expect(filterSurahs('115')).toHaveLength(0);
    expect(filterSurahs('0')).toHaveLength(0);
  });

  it('يجدها باسمها اللاتيني', () => {
    expect(filterSurahs('baqara')[0].number).toBe(2);
  });

  it('يعيد كل السور حين يكون البحث فارغاً', () => {
    expect(filterSurahs('')).toHaveLength(114);
  });
});

describe('البحث في نصّ الآيات', () => {
  it('يجد آيات تحوي العبارة', () => {
    const results = searchQuran('الحمد لله رب العالمين', 10);

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].surah.number).toBeGreaterThanOrEqual(1);
    expect(results[0].verse).toBeGreaterThanOrEqual(1);
  });

  it('يحترم الحدّ الأقصى للنتائج', () => {
    expect(searchQuran('الله', 5).length).toBeLessThanOrEqual(5);
  });

  it('يعيد نصّ الآية مع مرجعها', () => {
    const [first] = searchQuran('الرحمن الرحيم', 1);

    expect(typeof first.text).toBe('string');
    expect(first.text.length).toBeGreaterThan(0);
  });
});

describe('البسملة', () => {
  it('لا تُعرض في الفاتحة لأنها آيتها الأولى', () => {
    expect(showsBasmala(1)).toBe(false);
  });

  it('لا تُعرض في التوبة', () => {
    expect(showsBasmala(9)).toBe(false);
  });

  it('تُعرض في سائر السور', () => {
    expect(showsBasmala(2)).toBe(true);
    expect(showsBasmala(114)).toBe(true);
  });
});
