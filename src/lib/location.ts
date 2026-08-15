/**
 * تحديد الموقع الجغرافي — يُستخدم مرة واحدة ثم يُحفظ محلياً،
 * فالمواقيت تُحسب رياضياً بعدها دون الحاجة لتشغيل الـ GPS في كل مرة.
 */

import { Platform } from 'react-native';
import * as Location from 'expo-location';

import type { City } from './cities';
import type { SavedLocation } from './settings';

export type LocationError =
  | 'permission-denied'
  | 'unavailable'
  | 'timeout';

export interface LocationResult {
  ok: true;
  location: SavedLocation;
}

export interface LocationFailure {
  ok: false;
  error: LocationError;
}

/**
 * رسائل الفشل — لكلٍّ صيغتان لأن مصدر الإذن يختلف:
 * في المتصفّح يُمنح من شريط العنوان، وفي التطبيق من إعدادات النظام.
 */
const MESSAGES: Record<LocationError, { native: string; web: string }> = {
  'permission-denied': {
    native:
      'لم يُسمح بالوصول إلى الموقع. يمكنك السماح به من إعدادات الجهاز، '
      + 'أو اختيار مدينتك من القائمة.',
    web:
      'لم يسمح المتصفّح بالوصول إلى الموقع. يمكنك السماح به من أيقونة القفل '
      + 'في شريط العنوان، أو اختيار مدينتك من القائمة.',
  },
  unavailable: {
    native: 'تعذّر تحديد الموقع. تأكّد من تفعيل خدمة الموقع في جهازك، أو اختر مدينتك من القائمة.',
    web: 'تعذّر على المتصفّح تحديد موقعك. اختر مدينتك من القائمة بدلاً من ذلك.',
  },
  timeout: {
    native: 'استغرق تحديد الموقع وقتاً طويلاً. حاول مرّة أخرى في مكان مكشوف، أو اختر مدينتك.',
    web: 'استغرق تحديد الموقع وقتاً طويلاً. اختر مدينتك من القائمة بدلاً من الانتظار.',
  },
};

export function locationErrorMessage(error: LocationError): string {
  return MESSAGES[error][Platform.OS === 'web' ? 'web' : 'native'];
}

/** يحاول قراءة اسم المدينة والدولة — فشله لا يمنع حساب المواقيت */
async function resolvePlaceName(
  latitude: number,
  longitude: number,
): Promise<{ city: string | null; country: string | null }> {
  try {
    const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (!place) return { city: null, country: null };

    return {
      city: place.city ?? place.subregion ?? place.region ?? null,
      country: place.country ?? null,
    };
  } catch {
    return { city: null, country: null };
  }
}

/**
 * يطلب الإذن ثم يحدّد الموقع.
 * يجرّب آخر موقع معروف أولاً لأنه فوري، ويقع على القراءة الحيّة إن لم يوجد.
 */
export async function detectLocation(): Promise<LocationResult | LocationFailure> {
  const { status } = await Location.requestForegroundPermissionsAsync();

  if (status !== Location.PermissionStatus.GRANTED) {
    return { ok: false, error: 'permission-denied' };
  }

  try {
    const enabled = await Location.hasServicesEnabledAsync();
    if (!enabled) return { ok: false, error: 'unavailable' };

    const position =
      (await Location.getLastKnownPositionAsync({ maxAge: 60 * 60 * 1000 })) ??
      (await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      }));

    if (!position) return { ok: false, error: 'unavailable' };

    const { latitude, longitude } = position.coords;
    const place = await resolvePlaceName(latitude, longitude);

    return {
      ok: true,
      location: {
        latitude,
        longitude,
        city: place.city,
        country: place.country,
        updatedAt: Date.now(),
        manual: false,
      },
    };
  } catch {
    return { ok: false, error: 'unavailable' };
  }
}

/** يبني موقعاً من إحداثيات أدخلها المستخدم يدوياً */
export async function buildManualLocation(
  latitude: number,
  longitude: number,
): Promise<SavedLocation> {
  const place = await resolvePlaceName(latitude, longitude);

  return {
    latitude,
    longitude,
    city: place.city,
    country: place.country,
    updatedAt: Date.now(),
    manual: true,
  };
}

/**
 * يبني موقعاً من مدينة مختارة من القائمة المدمجة.
 *
 * لا نستدعي reverse geocoding هنا: الاسم معروف مسبقاً وموثوق، والاستدعاء
 * يحتاج شبكة وقد يعيد اسماً بلغة أخرى أو لا يعيد شيئاً على الويب.
 */
export function buildCityLocation(city: City): SavedLocation {
  return {
    latitude: city.latitude,
    longitude: city.longitude,
    city: city.name,
    country: city.country,
    updatedAt: Date.now(),
    manual: true,
  };
}

export function isValidCoordinate(latitude: number, longitude: number): boolean {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

/** وصف مقروء للموقع لعرضه في الواجهة */
export function describeLocation(
  location: SavedLocation,
  useArabicNumerals: boolean,
): string {
  if (location.city) {
    return location.country ? `${location.city}، ${location.country}` : location.city;
  }

  const format = (n: number) => {
    const text = n.toFixed(2);
    return useArabicNumerals ? text.replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]) : text;
  };

  return `${format(location.latitude)}، ${format(location.longitude)}`;
}
