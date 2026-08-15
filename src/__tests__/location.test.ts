import { CITIES } from '../lib/cities';
import {
  buildCityLocation,
  describeLocation,
  isValidCoordinate,
  locationErrorMessage,
} from '../lib/location';

const makkah = CITIES.find((c) => c.name === 'مكة المكرّمة')!;

describe('التحقّق من الإحداثيات', () => {
  it('يقبل إحداثيات صحيحة', () => {
    expect(isValidCoordinate(21.4225, 39.8262)).toBe(true);
    expect(isValidCoordinate(0, 0)).toBe(true);
    expect(isValidCoordinate(-33.8688, 151.2093)).toBe(true);
  });

  it('يقبل حدود المدى', () => {
    expect(isValidCoordinate(90, 180)).toBe(true);
    expect(isValidCoordinate(-90, -180)).toBe(true);
  });

  it('يرفض ما تجاوز خط العرض', () => {
    expect(isValidCoordinate(91, 0)).toBe(false);
    expect(isValidCoordinate(-90.5, 0)).toBe(false);
  });

  it('يرفض ما تجاوز خط الطول', () => {
    expect(isValidCoordinate(0, 181)).toBe(false);
    expect(isValidCoordinate(0, -200)).toBe(false);
  });

  it('يرفض ما ليس عدداً منتهياً', () => {
    expect(isValidCoordinate(NaN, 0)).toBe(false);
    expect(isValidCoordinate(0, NaN)).toBe(false);
    expect(isValidCoordinate(Infinity, 0)).toBe(false);
    expect(isValidCoordinate(Number('نص'), 10)).toBe(false);
  });
});

describe('بناء الموقع من مدينة', () => {
  it('يحفظ اسم المدينة والدولة مع الإحداثيات', () => {
    const location = buildCityLocation(makkah);

    expect(location.city).toBe('مكة المكرّمة');
    expect(location.country).toBe('السعودية');
    expect(location.latitude).toBe(makkah.latitude);
    expect(location.longitude).toBe(makkah.longitude);
  });

  it('يُعلّمه اختياراً يدوياً ويختمه بوقت', () => {
    const before = Date.now();
    const location = buildCityLocation(makkah);

    expect(location.manual).toBe(true);
    expect(location.updatedAt).toBeGreaterThanOrEqual(before);
  });

  it('ينتج إحداثيات صالحة لكل مدن القائمة', () => {
    for (const city of CITIES) {
      const location = buildCityLocation(city);
      expect(isValidCoordinate(location.latitude, location.longitude)).toBe(true);
    }
  });
});

describe('وصف الموقع للعرض', () => {
  it('يعرض اسم المدينة والدولة لا الإحداثيات الخام', () => {
    const text = describeLocation(buildCityLocation(makkah), false);

    expect(text).toBe('مكة المكرّمة، السعودية');
    expect(text).not.toMatch(/\d/);
  });

  it('يقع على الإحداثيات إن لم يُعرف الاسم', () => {
    const text = describeLocation(
      { latitude: 21.42, longitude: 39.83, city: null, country: null, updatedAt: 0, manual: true },
      false,
    );

    expect(text).toMatch(/21\.42/);
  });

  it('يحوّل الإحداثيات إلى أرقام عربية عند اختيارها', () => {
    const text = describeLocation(
      { latitude: 21.42, longitude: 39.83, city: null, country: null, updatedAt: 0, manual: true },
      true,
    );

    expect(text).toMatch(/[٠-٩]/);
    expect(text).not.toMatch(/[0-9]/);
  });
});

describe('رسائل فشل تحديد الموقع', () => {
  it('لكل سبب رسالة عربية تقترح بديلاً', () => {
    for (const error of ['permission-denied', 'unavailable', 'timeout'] as const) {
      const message = locationErrorMessage(error);
      expect(message.length).toBeGreaterThan(20);
      expect(message).toMatch(/[؀-ۿ]/);
      expect(message).toMatch(/مدينت|القائمة/);
    }
  });
});
