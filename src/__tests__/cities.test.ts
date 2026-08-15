import {
  CITIES,
  SUGGESTED_CITIES,
  normalizeArabic,
  searchCities,
} from '../lib/cities';

describe('توحيد الكتابة العربية', () => {
  it('يُسقط التشكيل', () => {
    expect(normalizeArabic('مَكَّةُ')).toBe(normalizeArabic('مكة'));
  });

  it('يوحّد الهمزات والتاء المربوطة والألف المقصورة', () => {
    expect(normalizeArabic('أحمد')).toBe(normalizeArabic('احمد'));
    expect(normalizeArabic('جدة')).toBe(normalizeArabic('جده'));
    expect(normalizeArabic('مصطفى')).toBe(normalizeArabic('مصطفي'));
  });
});

describe('البحث عن المدن', () => {
  it('يجد المدينة باسمها كاملاً', () => {
    const found = searchCities('الرياض');
    expect(found[0].name).toBe('الرياض');
    expect(found[0].country).toBe('السعودية');
  });

  it('يجدها ببادئة قصيرة', () => {
    expect(searchCities('مك').some((c) => c.name === 'مكة المكرّمة')).toBe(true);
  });

  it('يتجاوز اختلاف التشكيل وشكل التاء', () => {
    expect(searchCities('مكه').some((c) => c.name === 'مكة المكرّمة')).toBe(true);
    expect(searchCities('جده').some((c) => c.name === 'جدّة')).toBe(true);
  });

  it('يبحث بالاسم اللاتيني', () => {
    expect(searchCities('istanbul').some((c) => c.name === 'إسطنبول')).toBe(true);
    expect(searchCities('cairo').some((c) => c.name === 'القاهرة')).toBe(true);
  });

  it('يبحث باسم الدولة', () => {
    const found = searchCities('المغرب');
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((c) => c.country === 'المغرب')).toBe(true);
  });

  it('يقدّم مطابقة البادئة على التضمين', () => {
    const found = searchCities('الدوحة');
    expect(found[0].name).toBe('الدوحة');
  });

  it('يعيد قائمة فارغة للبحث الفارغ أو ما لا مطابق له', () => {
    expect(searchCities('')).toEqual([]);
    expect(searchCities('   ')).toEqual([]);
    expect(searchCities('مدينة لا وجود لها ألبتة')).toEqual([]);
  });

  it('يحترم الحدّ الأقصى للنتائج', () => {
    expect(searchCities('ا', 3).length).toBeLessThanOrEqual(3);
  });
});

describe('سلامة قائمة المدن', () => {
  it('كل الإحداثيات ضمن المدى الصحيح', () => {
    for (const city of CITIES) {
      expect(city.latitude).toBeGreaterThanOrEqual(-90);
      expect(city.latitude).toBeLessThanOrEqual(90);
      expect(city.longitude).toBeGreaterThanOrEqual(-180);
      expect(city.longitude).toBeLessThanOrEqual(180);
    }
  });

  it('لا تتكرّر مدينة باسم ودولة واحدة', () => {
    const keys = CITIES.map((c) => `${c.name}|${c.country}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('كل المدن المقترحة موجودة في القائمة', () => {
    expect(SUGGESTED_CITIES.length).toBeGreaterThan(0);
    for (const city of SUGGESTED_CITIES) {
      expect(CITIES).toContain(city);
    }
  });
});
