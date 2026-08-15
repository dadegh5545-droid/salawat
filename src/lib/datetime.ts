/**
 * أدوات الوقت والتاريخ بالعربية.
 *
 * التاريخ الهجري يُحسب بالتقويم الجدولي (tabular) بدل Intl، لأن دعم
 * التقاويم في Hermes يختلف بين الأجهزة ويعطي نتائج غير حتمية.
 * الفرق عن أم القرى لا يتجاوز يوماً واحداً غالباً، ولذلك يوجد
 * `hijriOffset` في الإعدادات ليضبطه المستخدم حسب بلده.
 */

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export const HIJRI_MONTHS = [
  'محرّم',
  'صفر',
  'ربيع الأوّل',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوّال',
  'ذو القعدة',
  'ذو الحجّة',
] as const;

export const GREGORIAN_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
] as const;

export const WEEKDAYS = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
] as const;

/** يحوّل الأرقام اللاتينية في نصّ إلى أرقام عربية-هندية */
export function toArabicNumerals(input: string): string {
  return input.replace(/[0-9]/g, (d) => ARABIC_DIGITS[Number(d)]);
}

/** يطبّق تحويل الأرقام فقط إذا اختار المستخدم ذلك */
export function localizeDigits(input: string, useArabicNumerals: boolean): string {
  return useArabicNumerals ? toArabicNumerals(input) : input;
}

/**
 * يحوّل الأرقام العربية-الهندية إلى لاتينية.
 * يلزم عند قراءة ما يكتبه المستخدم: من يبحث عن السورة ١٨ يقصد 18.
 * يشمل الشكل الفارسي (۰۱۲…) لأن بعض لوحات المفاتيح تُخرجه.
 */
export function normalizeDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/**
 * علامة نهاية الآية: ۝ متبوعاً برقمها.
 *
 * المحرف ۝ (U+06DD) يضمّ الأرقام التي تليه داخل الدائرة، لكنه لا يفعل ذلك
 * إلا مع الأرقام العربية-الهندية ودون فاصل بينهما. لذا يبقى رقم الآية
 * بالأرقام العربية دائماً ولو اختار المستخدم اللاتينية في بقية التطبيق.
 */
export function ayahMark(verse: number): string {
  return '۝' + toArabicNumerals(String(verse));
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export interface TimeFormatOptions {
  use24h: boolean;
  useArabicNumerals: boolean;
}

/** ينسّق وقتاً بصيغة ١٢ أو ٢٤ ساعة، ويُرجع الرقم واللاحقة منفصلين للتحكّم في الخط */
export function formatTimeParts(
  date: Date,
  { use24h, useArabicNumerals }: TimeFormatOptions,
): { time: string; suffix: string } {
  const hours = date.getHours();
  const minutes = date.getMinutes();

  if (use24h) {
    return {
      time: localizeDigits(`${pad(hours)}:${pad(minutes)}`, useArabicNumerals),
      suffix: '',
    };
  }

  const suffix = hours < 12 ? 'ص' : 'م';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return {
    time: localizeDigits(`${hour12}:${pad(minutes)}`, useArabicNumerals),
    suffix,
  };
}

export function formatTime(date: Date, options: TimeFormatOptions): string {
  const { time, suffix } = formatTimeParts(date, options);
  return suffix ? `${time} ${suffix}` : time;
}

/**
 * ينسّق مدّة بالمللي ثانية إلى `س:دد:ثث` (أو `دد:ثث` لأقل من ساعة).
 * يُستخدم في العدّ التنازلي، لذا يُقرّب للأسفل ولا يُظهر قيماً سالبة.
 */
export function formatCountdown(ms: number, useArabicNumerals: boolean): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;

  const raw =
    hours > 0
      ? `${hours}:${pad(minutes)}:${pad(seconds)}`
      : `${pad(minutes)}:${pad(seconds)}`;

  return localizeDigits(raw, useArabicNumerals);
}

/** وصف مختصر للمدّة المتبقية، مثل «بعد ساعتين و١٥ دقيقة» */
export function describeRemaining(ms: number, useArabicNumerals: boolean): string {
  const totalMinutes = Math.max(0, Math.round(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (totalMinutes < 1) return 'الآن';

  const parts: string[] = [];
  if (hours > 0) parts.push(pluralizeAr(hours, 'ساعة', 'ساعتان', 'ساعات', useArabicNumerals));
  if (minutes > 0) parts.push(pluralizeAr(minutes, 'دقيقة', 'دقيقتان', 'دقائق', useArabicNumerals));

  return `بعد ${parts.join(' و')}`;
}

/** صيغة الجمع العربية: مفرد / مثنّى / جمع قلّة (٣-١٠) / تمييز مفرد منصوب (١١+) */
function pluralizeAr(
  count: number,
  singular: string,
  dual: string,
  plural: string,
  useArabicNumerals: boolean,
): string {
  if (count === 1) return singular;
  if (count === 2) return dual;
  const n = localizeDigits(String(count), useArabicNumerals);
  if (count >= 3 && count <= 10) return `${n} ${plural}`;
  return `${n} ${singular}`;
}

export interface HijriDate {
  year: number;
  month: number; // 1-12
  day: number;
  monthName: string;
}

/** التاريخ الميلادي → يوم يوليان */
function toJulianDay(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

/**
 * تحويل ميلادي → هجري بالتقويم الجدولي.
 * `offsetDays` يزيح النتيجة لمطابقة التقويم المحلي (عادةً بين -٢ و+٢).
 */
export function toHijri(date: Date, offsetDays = 0): HijriDate {
  const shifted = new Date(date.getTime());
  shifted.setDate(shifted.getDate() + offsetDays);

  const jd =
    toJulianDay(shifted.getFullYear(), shifted.getMonth() + 1, shifted.getDate()) - 1948440 + 10632;

  const n = Math.floor((jd - 1) / 10631);
  let l = jd - 10631 * n + 354;

  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);

  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;

  const month = Math.floor((24 * l) / 709);
  const day = l - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;

  return { year, month, day, monthName: HIJRI_MONTHS[month - 1] ?? '' };
}

export function formatHijri(date: Date, offsetDays: number, useArabicNumerals: boolean): string {
  const h = toHijri(date, offsetDays);
  const day = localizeDigits(String(h.day), useArabicNumerals);
  const year = localizeDigits(String(h.year), useArabicNumerals);
  return `${day} ${h.monthName} ${year}هـ`;
}

export function formatGregorian(date: Date, useArabicNumerals: boolean): string {
  const day = localizeDigits(String(date.getDate()), useArabicNumerals);
  const year = localizeDigits(String(date.getFullYear()), useArabicNumerals);
  return `${day} ${GREGORIAN_MONTHS[date.getMonth()]} ${year}`;
}

export function weekdayName(date: Date): string {
  return WEEKDAYS[date.getDay()];
}

/** بداية اليوم — تُستخدم لمقارنة التواريخ دون الوقت */
export function startOfDay(date: Date): Date {
  const d = new Date(date.getTime());
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
