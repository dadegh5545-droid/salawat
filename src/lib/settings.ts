/**
 * نموذج الإعدادات وتخزينه محلياً.
 * كل حالة التطبيق الدائمة تمرّ من هنا — لا يوجد خادم.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'salawat:settings:v1';

/** مفاتيح الأوقات الستّة كما تسمّيها adhan */
export const PRAYER_KEYS = [
  'fajr',
  'sunrise',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
] as const;

export type PrayerKey = (typeof PRAYER_KEYS)[number];

/** الأسماء العربية وما إذا كان الوقت صلاة مفروضة (الشروق ليس صلاة) */
export const PRAYER_META: Record<
  PrayerKey,
  { name: string; isPrayer: boolean; note?: string }
> = {
  fajr: { name: 'الفجر', isPrayer: true },
  sunrise: { name: 'الشروق', isPrayer: false, note: 'نهاية وقت الفجر' },
  dhuhr: { name: 'الظهر', isPrayer: true },
  asr: { name: 'العصر', isPrayer: true },
  maghrib: { name: 'المغرب', isPrayer: true },
  isha: { name: 'العشاء', isPrayer: true },
};

export type MethodKey =
  | 'MuslimWorldLeague'
  | 'Egyptian'
  | 'Karachi'
  | 'UmmAlQura'
  | 'Dubai'
  | 'MoonsightingCommittee'
  | 'NorthAmerica'
  | 'Kuwait'
  | 'Qatar'
  | 'Singapore'
  | 'Tehran'
  | 'Turkey';

/** وصف عربي لكل طريقة حساب ليختار المستخدم بوعي */
export const METHOD_META: Record<MethodKey, { name: string; hint: string }> = {
  UmmAlQura: { name: 'أم القرى', hint: 'مكة المكرّمة — المعتمدة في السعودية' },
  MuslimWorldLeague: { name: 'رابطة العالم الإسلامي', hint: 'شائعة في أوروبا وأجزاء من آسيا' },
  Egyptian: { name: 'الهيئة المصرية العامة للمساحة', hint: 'مصر وأفريقيا وبلاد الشام' },
  Karachi: { name: 'جامعة العلوم الإسلامية بكراتشي', hint: 'باكستان والهند وبنغلاديش' },
  Dubai: { name: 'دبي', hint: 'الإمارات العربية المتحدة' },
  Qatar: { name: 'قطر', hint: 'الأوقاف القطرية' },
  Kuwait: { name: 'الكويت', hint: 'الأوقاف الكويتية' },
  Singapore: { name: 'سنغافورة', hint: 'سنغافورة وماليزيا وإندونيسيا' },
  Turkey: { name: 'ديانت التركية', hint: 'تركيا' },
  Tehran: { name: 'جامعة طهران', hint: 'إيران' },
  NorthAmerica: { name: 'ISNA', hint: 'أمريكا الشمالية' },
  MoonsightingCommittee: { name: 'لجنة رؤية الهلال', hint: 'مناسبة لخطوط العرض العالية' },
};

export type MadhabKey = 'shafi' | 'hanafi';

export const MADHAB_META: Record<MadhabKey, { name: string; hint: string }> = {
  shafi: { name: 'الجمهور', hint: 'الشافعي والمالكي والحنبلي — ظلّ المثل' },
  hanafi: { name: 'الحنفي', hint: 'ظلّ المثلين — العصر متأخّر' },
};

export type ThemePreference = 'system' | 'dark' | 'light';

// ────────────────────────────────────────────── الأوراد اليومية

export type WirdId = 'morningAdhkar' | 'eveningAdhkar' | 'quran' | 'tasbih';

export const WIRD_IDS: WirdId[] = ['morningAdhkar', 'eveningAdhkar', 'quran', 'tasbih'];

/**
 * تذكير يومي مرتبط بوقت صلاة مع إزاحة بالدقائق.
 *
 * الربط بالصلاة لا بساعة ثابتة مقصود: وقت أذكار الصباح من الفجر إلى
 * الشروق، والمساء من العصر إلى المغرب، وهذه أوقات تتغيّر كل يوم.
 */
export interface Wird {
  enabled: boolean;
  anchor: PrayerKey;
  /** إزاحة بالدقائق بعد الوقت المرجعي (سالبة = قبله) */
  offsetMinutes: number;
}

export const WIRD_META: Record<
  WirdId,
  { name: string; hint: string; title: string; body: string }
> = {
  morningAdhkar: {
    name: 'أذكار الصباح',
    hint: 'وقتها من الفجر إلى الشروق',
    title: 'أذكار الصباح',
    body: 'ابدأ يومك بذكر الله',
  },
  eveningAdhkar: {
    name: 'أذكار المساء',
    hint: 'وقتها من العصر إلى المغرب',
    title: 'أذكار المساء',
    body: 'حان وقت أذكار المساء',
  },
  quran: {
    name: 'ورد القرآن',
    hint: 'تذكير يومي بالقراءة',
    title: 'ورد القرآن',
    body: 'لا تنسَ وردك اليوم من كتاب الله',
  },
  tasbih: {
    name: 'التسبيح',
    hint: 'تذكير بالتسبيح والاستغفار',
    title: 'التسبيح',
    body: 'سبحان الله وبحمده، سبحان الله العظيم',
  },
};

export const DEFAULT_WIRD: Record<WirdId, Wird> = {
  morningAdhkar: { enabled: true, anchor: 'fajr', offsetMinutes: 30 },
  eveningAdhkar: { enabled: true, anchor: 'asr', offsetMinutes: 30 },
  quran: { enabled: false, anchor: 'maghrib', offsetMinutes: 60 },
  tasbih: { enabled: false, anchor: 'isha', offsetMinutes: 30 },
};

export interface SavedLocation {
  latitude: number;
  longitude: number;
  /** اسم المدينة إن توفّر من reverse geocoding */
  city: string | null;
  country: string | null;
  /** وقت آخر تحديث بالمللي ثانية */
  updatedAt: number;
  /** true إذا أدخل المستخدم الموقع يدوياً بدل GPS */
  manual: boolean;
}

/** علامة مرجعية على آية بعينها */
export interface Bookmark {
  surah: number;
  verse: number;
  /** وقت الإضافة بالمللي ثانية — للترتيب */
  addedAt: number;
}

/** مفتاح فريد للعلامة، يُستعمل للمقارنة والحذف */
export function bookmarkKey(surah: number, verse: number): string {
  return `${surah}:${verse}`;
}

export function hasBookmark(bookmarks: Bookmark[], surah: number, verse: number): boolean {
  return bookmarks.some((b) => b.surah === surah && b.verse === verse);
}

/**
 * يضيف العلامة أو يزيلها إن كانت موجودة.
 * الأحدث تتصدّر القائمة لأنها الأقرب إلى ما يقرأه المستخدم الآن.
 */
export function toggleBookmark(
  bookmarks: Bookmark[],
  surah: number,
  verse: number,
  now: number,
): Bookmark[] {
  if (hasBookmark(bookmarks, surah, verse)) {
    return bookmarks.filter((b) => !(b.surah === surah && b.verse === verse));
  }
  return [{ surah, verse, addedAt: now }, ...bookmarks];
}

export interface Settings {
  method: MethodKey;
  madhab: MadhabKey;
  /** تعديل يدوي بالدقائق لكل وقت (يُضاف إلى ناتج الحساب) */
  adjustments: Record<PrayerKey, number>;
  /** تفعيل إشعار الأذان لكل وقت */
  notifications: Record<PrayerKey, boolean>;
  /** تنبيه إضافي قبل الأذان بعدد دقائق — صفر يعني معطّل */
  reminderMinutes: number;
  use24h: boolean;
  useArabicNumerals: boolean;
  /** إزاحة التاريخ الهجري بالأيام */
  hijriOffset: number;
  themePreference: ThemePreference;
  location: SavedLocation | null;
  /** آخر موضع قراءة في المصحف، لاستئنافه عند العودة */
  lastRead: { surah: number; verse: number } | null;
  /** آيات علّمها المستخدم للرجوع إليها، الأحدث أوّلاً */
  bookmarks: Bookmark[];
  /** تكبير/تصغير النص القرآني بالنقاط */
  quranFontScale: number;
  /** تذكيرات الأوراد اليومية */
  wird: Record<WirdId, Wird>;
  /** عدّاد التسبيح — يُصفَّر تلقائياً مع كل يوم جديد */
  tasbih: { date: string; count: number; total: number };
}

export const DEFAULT_SETTINGS: Settings = {
  method: 'UmmAlQura',
  madhab: 'shafi',
  adjustments: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
  notifications: {
    fajr: true,
    sunrise: false,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
  },
  reminderMinutes: 0,
  use24h: false,
  useArabicNumerals: false,
  hijriOffset: 0,
  themePreference: 'system',
  location: null,
  lastRead: null,
  bookmarks: [],
  quranFontScale: 0,
  wird: DEFAULT_WIRD,
  tasbih: { date: '', count: 0, total: 0 },
};

/**
 * يدمج المخزَّن فوق الافتراضي حقلاً بحقل، حتى لا تنكسر الإعدادات
 * عند إضافة حقول جديدة في إصدار لاحق.
 */
function merge(stored: unknown): Settings {
  if (!stored || typeof stored !== 'object') return DEFAULT_SETTINGS;
  const s = stored as Partial<Settings>;

  return {
    ...DEFAULT_SETTINGS,
    ...s,
    adjustments: { ...DEFAULT_SETTINGS.adjustments, ...(s.adjustments ?? {}) },
    notifications: { ...DEFAULT_SETTINGS.notifications, ...(s.notifications ?? {}) },
    location: s.location ?? null,
    lastRead: s.lastRead ?? null,
    bookmarks: Array.isArray(s.bookmarks) ? s.bookmarks : [],
    wird: {
      ...DEFAULT_WIRD,
      ...(s.wird ?? {}),
    },
    tasbih: s.tasbih ?? DEFAULT_SETTINGS.tasbih,
  };
}

export async function loadSettings(): Promise<Settings> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? merge(JSON.parse(raw)) : DEFAULT_SETTINGS;
  } catch {
    // تخزين تالف أو غير متاح — نبدأ من الافتراضي بدل أن يفشل الإقلاع
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // الفشل هنا غير حرج: الإعدادات تبقى فعّالة في الذاكرة لهذه الجلسة
  }
}
