/**
 * نظام التصميم — لوحة ألوان مزدوجة (ليلي/نهاري) ومقاييس موحّدة.
 * كل الألوان تُقرأ من هنا فقط، لا ألوان صريحة داخل المكوّنات.
 */

export type ThemeName = 'dark' | 'light';

export interface Theme {
  name: ThemeName;
  /** تدرّج الخلفية الرئيسي من الأعلى للأسفل */
  backdrop: readonly [string, string, string];
  surface: string;
  surfaceStrong: string;
  border: string;
  text: string;
  textMuted: string;
  textFaint: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  /** لون البطاقة البارزة (الصلاة القادمة) */
  heroTint: readonly [string, string];
  danger: string;
  /** خلفية الأوراق المنبثقة (اختيار الطريقة، إدخال الموقع) */
  sheet: string;
  /** خلفية شريط التبويب — شبه معتمة ليظهر ما تحتها */
  bar: string;
  /** ظل البطاقات — يُدمج مباشرة في style */
  shadow: {
    shadowColor: string;
    shadowOpacity: number;
    shadowRadius: number;
    shadowOffset: { width: number; height: number };
    elevation: number;
  };
}

/**
 * فحمي محايد: لا لون طاغٍ، فيبقى النص القرآني هو ما يلفت النظر.
 * التمييز فضّي في الليلي وفحمي داكن في النهاري، وكلاهما عالي التباين.
 */
const dark: Theme = {
  name: 'dark',
  backdrop: ['#0B0B0D', '#17181C', '#0E0F12'],
  surface: 'rgba(255, 255, 255, 0.055)',
  surfaceStrong: 'rgba(255, 255, 255, 0.10)',
  border: 'rgba(255, 255, 255, 0.11)',
  text: '#F5F5F7',
  textMuted: '#9BA1AA',
  textFaint: '#666D77',
  accent: '#C7CBD1',
  accentSoft: 'rgba(199, 203, 209, 0.13)',
  onAccent: '#17181C',
  heroTint: ['rgba(199, 203, 209, 0.11)', 'rgba(199, 203, 209, 0.02)'],
  danger: '#F87171',
  sheet: '#17181C',
  bar: 'rgba(11, 11, 13, 0.96)',
  shadow: {
    shadowColor: '#000000',
    shadowOpacity: 0.4,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
};

const light: Theme = {
  name: 'light',
  backdrop: ['#FAFAFB', '#F1F2F4', '#FAFAFB'],
  surface: '#FFFFFF',
  surfaceStrong: '#FFFFFF',
  border: 'rgba(11, 11, 13, 0.10)',
  text: '#17181C',
  textMuted: '#5C636D',
  textFaint: '#9AA0A8',
  accent: '#3A3F47',
  accentSoft: 'rgba(58, 63, 71, 0.075)',
  onAccent: '#FFFFFF',
  heroTint: ['rgba(58, 63, 71, 0.07)', 'rgba(58, 63, 71, 0.01)'],
  danger: '#DC2626',
  sheet: '#FFFFFF',
  bar: 'rgba(255, 255, 255, 0.97)',
  shadow: {
    shadowColor: '#0B0B0D',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
};

export const themes: Record<ThemeName, Theme> = { dark, light };

/** مقاييس التباعد — مضاعفات 4 */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 22,
  pill: 999,
} as const;

/**
 * الخطوط المحمّلة في App.tsx.
 * Tajawal للواجهة، و Amiri للنص القرآني والأذكار لأنه خط نسخ مصمّم
 * للنصوص المشكّلة ويعرض علامات الوقف والرسم العثماني عرضاً صحيحاً.
 */
export const fonts = {
  regular: 'Tajawal_400Regular',
  medium: 'Tajawal_500Medium',
  bold: 'Tajawal_700Bold',
  quran: 'Amiri_400Regular',
  quranBold: 'Amiri_700Bold',
} as const;
