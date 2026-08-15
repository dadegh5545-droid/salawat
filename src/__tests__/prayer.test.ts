import { CITIES } from '../lib/cities';
import { buildCityLocation } from '../lib/location';
import { computeDayTimes, findUpcoming } from '../lib/prayer';
import { DEFAULT_SETTINGS, PRAYER_KEYS } from '../lib/settings';

const makkah = buildCityLocation(CITIES.find((c) => c.name === 'مكة المكرّمة')!);
const london = buildCityLocation(CITIES.find((c) => c.name === 'لندن')!);

/** يوم ثابت حتى لا يتغيّر الاختبار بتغيّر تاريخ التشغيل */
const DAY = new Date('2026-08-15T09:00:00Z');

describe('حساب المواقيت بعد اختيار مدينة', () => {
  it('يعطي المواقيت الستّة مرتّبة تصاعدياً', () => {
    const day = computeDayTimes(makkah, DEFAULT_SETTINGS, DAY);

    expect(day.entries).toHaveLength(PRAYER_KEYS.length);

    const times = day.entries.map((e) => e.time.getTime());
    expect([...times].sort((a, b) => a - b)).toEqual(times);
  });

  it('يعطي لكل وقت اسماً عربياً وتاريخاً صالحاً', () => {
    const day = computeDayTimes(makkah, DEFAULT_SETTINGS, DAY);

    for (const entry of day.entries) {
      expect(entry.name).toMatch(/[؀-ۿ]/);
      expect(Number.isNaN(entry.time.getTime())).toBe(false);
    }
  });

  it('يختلف باختلاف المدينة', () => {
    const inMakkah = computeDayTimes(makkah, DEFAULT_SETTINGS, DAY);
    const inLondon = computeDayTimes(london, DEFAULT_SETTINGS, DAY);

    const fajrMakkah = inMakkah.entries.find((e) => e.key === 'fajr')!.time.getTime();
    const fajrLondon = inLondon.entries.find((e) => e.key === 'fajr')!.time.getTime();

    expect(fajrMakkah).not.toBe(fajrLondon);
  });

  it('يطبّق التعديل اليدوي بالدقائق', () => {
    const base = computeDayTimes(makkah, DEFAULT_SETTINGS, DAY);
    const shifted = computeDayTimes(
      makkah,
      { ...DEFAULT_SETTINGS, adjustments: { ...DEFAULT_SETTINGS.adjustments, fajr: 5 } },
      DAY,
    );

    const before = base.entries.find((e) => e.key === 'fajr')!.time.getTime();
    const after = shifted.entries.find((e) => e.key === 'fajr')!.time.getTime();

    expect(after - before).toBe(5 * 60 * 1000);
  });

  it('يؤخّر العصر في المذهب الحنفي عن مذهب الجمهور', () => {
    const shafi = computeDayTimes(makkah, DEFAULT_SETTINGS, DAY);
    const hanafi = computeDayTimes(makkah, { ...DEFAULT_SETTINGS, madhab: 'hanafi' }, DAY);

    const asrShafi = shafi.entries.find((e) => e.key === 'asr')!.time.getTime();
    const asrHanafi = hanafi.entries.find((e) => e.key === 'asr')!.time.getTime();

    expect(asrHanafi).toBeGreaterThan(asrShafi);
  });

  it('يحسب قيام الليل بين المغرب وفجر الغد', () => {
    const day = computeDayTimes(makkah, DEFAULT_SETTINGS, DAY);

    expect(day.middleOfTheNight.getTime()).toBeLessThan(day.lastThirdOfTheNight.getTime());
  });
});

describe('الصلاة القادمة', () => {
  it('تقع بعد اللحظة الحالية', () => {
    const upcoming = findUpcoming(makkah, DEFAULT_SETTINGS, DAY);

    expect(upcoming).not.toBeNull();
    expect(upcoming!.entry.time.getTime()).toBeGreaterThan(DAY.getTime());
  });

  it('تنتقل إلى فجر الغد بعد آخر صلاة في اليوم', () => {
    const lateNight = new Date('2026-08-15T21:30:00Z');
    const upcoming = findUpcoming(makkah, DEFAULT_SETTINGS, lateNight);

    expect(upcoming).not.toBeNull();
    expect(upcoming!.entry.time.getTime()).toBeGreaterThan(lateNight.getTime());
  });
});
