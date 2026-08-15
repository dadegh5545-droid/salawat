import AsyncStorage from '@react-native-async-storage/async-storage';

import { CITIES } from '../lib/cities';
import { buildCityLocation } from '../lib/location';
import {
  DEFAULT_SETTINGS,
  hasBookmark,
  loadSettings,
  saveSettings,
  toggleBookmark,
  type Bookmark,
} from '../lib/settings';

const makkah = CITIES.find((c) => c.name === 'مكة المكرّمة')!;

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('حفظ المدينة واستعادتها', () => {
  it('يستعيد الموقع المحفوظ كما هو', async () => {
    const location = buildCityLocation(makkah);
    await saveSettings({ ...DEFAULT_SETTINGS, location });

    const restored = await loadSettings();

    expect(restored.location).toEqual(location);
    expect(restored.location?.city).toBe('مكة المكرّمة');
  });

  it('يبدأ بلا موقع عند أول تشغيل', async () => {
    const settings = await loadSettings();
    expect(settings.location).toBeNull();
  });

  it('يعود إلى الافتراضي إن كان المخزَّن تالفاً', async () => {
    await AsyncStorage.setItem('salawat:settings:v1', 'ليس JSON');

    const settings = await loadSettings();
    expect(settings.location).toBeNull();
    expect(settings.method).toBe(DEFAULT_SETTINGS.method);
  });

  it('يدمج الحقول الجديدة فوق المخزَّن القديم', async () => {
    // إعدادات نسخة أقدم لا تعرف العلامات المرجعية
    await AsyncStorage.setItem(
      'salawat:settings:v1',
      JSON.stringify({ method: 'Egyptian', use24h: true }),
    );

    const settings = await loadSettings();

    expect(settings.method).toBe('Egyptian');
    expect(settings.use24h).toBe(true);
    expect(settings.bookmarks).toEqual([]);
    expect(settings.madhab).toBe(DEFAULT_SETTINGS.madhab);
  });
});

describe('العلامات المرجعية', () => {
  const empty: Bookmark[] = [];

  it('تضيف علامة جديدة', () => {
    const next = toggleBookmark(empty, 18, 10, 1000);

    expect(next).toHaveLength(1);
    expect(hasBookmark(next, 18, 10)).toBe(true);
  });

  it('تزيل العلامة عند الضغط عليها ثانيةً', () => {
    const added = toggleBookmark(empty, 18, 10, 1000);
    const removed = toggleBookmark(added, 18, 10, 2000);

    expect(removed).toHaveLength(0);
    expect(hasBookmark(removed, 18, 10)).toBe(false);
  });

  it('تميّز بين آيتين في السورة نفسها', () => {
    let list = toggleBookmark(empty, 2, 255, 1000);
    list = toggleBookmark(list, 2, 286, 2000);

    expect(list).toHaveLength(2);
    expect(hasBookmark(list, 2, 255)).toBe(true);
    expect(hasBookmark(list, 2, 286)).toBe(true);
  });

  it('تميّز بين نفس رقم الآية في سورتين', () => {
    let list = toggleBookmark(empty, 2, 5, 1000);
    list = toggleBookmark(list, 3, 5, 2000);

    expect(list).toHaveLength(2);
    expect(hasBookmark(list, 2, 5)).toBe(true);
    expect(hasBookmark(list, 3, 5)).toBe(true);
  });

  it('تضع الأحدث في المقدّمة', () => {
    let list = toggleBookmark(empty, 1, 1, 1000);
    list = toggleBookmark(list, 2, 2, 2000);

    expect(list[0].surah).toBe(2);
  });

  it('تُحفظ وتُستعاد مع بقيّة الإعدادات', async () => {
    const bookmarks = toggleBookmark(empty, 36, 9, 1234);
    await saveSettings({ ...DEFAULT_SETTINGS, bookmarks });

    const restored = await loadSettings();

    expect(restored.bookmarks).toHaveLength(1);
    expect(hasBookmark(restored.bookmarks, 36, 9)).toBe(true);
  });
});

describe('موضع القراءة', () => {
  it('يُحفظ ويُستعاد', async () => {
    await saveSettings({ ...DEFAULT_SETTINGS, lastRead: { surah: 18, verse: 45 } });

    const restored = await loadSettings();

    expect(restored.lastRead).toEqual({ surah: 18, verse: 45 });
  });

  it('يُمحى عند طلب ذلك', async () => {
    await saveSettings({ ...DEFAULT_SETTINGS, lastRead: { surah: 18, verse: 45 } });
    await saveSettings({ ...DEFAULT_SETTINGS, lastRead: null });

    expect((await loadSettings()).lastRead).toBeNull();
  });
});

describe('إعدادات العرض', () => {
  it('تُحفظ وتُستعاد', async () => {
    await saveSettings({
      ...DEFAULT_SETTINGS,
      use24h: true,
      useArabicNumerals: true,
      themePreference: 'light',
      quranFontScale: 6,
      hijriOffset: -1,
    });

    const restored = await loadSettings();

    expect(restored.use24h).toBe(true);
    expect(restored.useArabicNumerals).toBe(true);
    expect(restored.themePreference).toBe('light');
    expect(restored.quranFontScale).toBe(6);
    expect(restored.hijriOffset).toBe(-1);
  });
});
