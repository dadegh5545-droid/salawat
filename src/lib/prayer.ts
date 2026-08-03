/**
 * حساب مواقيت الصلاة محلياً عبر مكتبة adhan — بلا إنترنت وبلا خادم.
 */

import {
  CalculationMethod,
  Coordinates,
  HighLatitudeRule,
  PolarCircleResolution,
  PrayerTimes,
  Qibla,
  SunnahTimes,
} from 'adhan';

import {
  PRAYER_KEYS,
  PRAYER_META,
  type PrayerKey,
  type Settings,
  type SavedLocation,
} from './settings';
import { addDays, startOfDay } from './datetime';

export interface PrayerEntry {
  key: PrayerKey;
  name: string;
  time: Date;
  /** الشروق ليس صلاة مفروضة — يُعرض للعلم فقط */
  isPrayer: boolean;
  note?: string;
}

export interface DayTimes {
  /** اليوم الذي حُسبت له المواقيت (منتصف الليل) */
  date: Date;
  entries: PrayerEntry[];
  /** منتصف الليل الشرعي وثلث الليل الأخير */
  middleOfTheNight: Date;
  lastThirdOfTheNight: Date;
}

/** يبني معاملات adhan من إعدادات المستخدم */
function buildParameters(settings: Settings, coordinates: Coordinates) {
  const params = CalculationMethod[settings.method]();

  params.madhab = settings.madhab;
  // يمنع أوقات فجر/عشاء غير منطقية في خطوط العرض العالية
  params.highLatitudeRule = HighLatitudeRule.recommended(coordinates);
  // يمنع القيم غير المعرّفة قرب الدائرتين القطبيتين
  params.polarCircleResolution = PolarCircleResolution.AqrabBalad;

  params.adjustments = { ...params.adjustments, ...settings.adjustments };

  return params;
}

export function toCoordinates(location: SavedLocation): Coordinates {
  return new Coordinates(location.latitude, location.longitude);
}

/** يحسب مواقيت يوم واحد */
export function computeDayTimes(
  location: SavedLocation,
  settings: Settings,
  date: Date,
): DayTimes {
  const coordinates = toCoordinates(location);
  const params = buildParameters(settings, coordinates);
  const times = new PrayerTimes(coordinates, date, params);
  const sunnah = new SunnahTimes(times);

  const entries: PrayerEntry[] = PRAYER_KEYS.map((key) => ({
    key,
    name: PRAYER_META[key].name,
    time: times[key],
    isPrayer: PRAYER_META[key].isPrayer,
    note: PRAYER_META[key].note,
  }));

  return {
    date: startOfDay(date),
    entries,
    middleOfTheNight: sunnah.middleOfTheNight,
    lastThirdOfTheNight: sunnah.lastThirdOfTheNight,
  };
}

export interface UpcomingPrayer {
  entry: PrayerEntry;
  /** الوقت السابق مباشرةً — لحساب نسبة تقدّم الفترة الحالية */
  previous: PrayerEntry | null;
  /** true إذا كان الوقت القادم في اليوم التالي */
  tomorrow: boolean;
}

/**
 * يجد الوقت القادم بعد `now`، متجاوزاً حدود اليوم.
 * يبحث في اليوم الحالي ثم التالي — العشاء يتبعه فجر الغد.
 */
export function findUpcoming(
  location: SavedLocation,
  settings: Settings,
  now: Date,
): UpcomingPrayer | null {
  const today = computeDayTimes(location, settings, now);
  const tomorrow = computeDayTimes(location, settings, addDays(now, 1));

  const timeline = [...today.entries, ...tomorrow.entries];
  const index = timeline.findIndex((e) => e.time.getTime() > now.getTime());

  if (index === -1) return null;

  return {
    entry: timeline[index],
    previous: index > 0 ? timeline[index - 1] : null,
    tomorrow: index >= today.entries.length,
  };
}

/** الوقت الحالي الذي نحن فيه الآن (آخر وقت مضى) */
export function findCurrent(
  location: SavedLocation,
  settings: Settings,
  now: Date,
): PrayerEntry | null {
  const today = computeDayTimes(location, settings, now);
  const yesterday = computeDayTimes(location, settings, addDays(now, -1));

  const timeline = [...yesterday.entries, ...today.entries];
  const past = timeline.filter((e) => e.time.getTime() <= now.getTime());

  return past.length > 0 ? past[past.length - 1] : null;
}

/**
 * نسبة تقدّم الفترة بين الوقت السابق والقادم (٠ إلى ١).
 * تُستخدم لشريط التقدّم في بطاقة الصلاة القادمة.
 */
export function periodProgress(upcoming: UpcomingPrayer, now: Date): number {
  if (!upcoming.previous) return 0;

  const start = upcoming.previous.time.getTime();
  const end = upcoming.entry.time.getTime();
  const span = end - start;

  if (span <= 0) return 0;

  return Math.min(1, Math.max(0, (now.getTime() - start) / span));
}

/** اتجاه القبلة بالدرجات من الشمال */
export function qiblaDirection(location: SavedLocation): number {
  return Qibla(toCoordinates(location));
}

/**
 * يبني جدولاً بالمواقيت لعدة أيام متتالية — يُستخدم لجدولة الإشعارات مسبقاً.
 */
export function computeSchedule(
  location: SavedLocation,
  settings: Settings,
  fromDate: Date,
  days: number,
): DayTimes[] {
  return Array.from({ length: days }, (_, i) =>
    computeDayTimes(location, settings, addDays(fromDate, i)),
  );
}
