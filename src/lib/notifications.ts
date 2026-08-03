/**
 * جدولة إشعارات الأذان محلياً.
 *
 * مواقيت الصلاة تتغيّر كل يوم، لذا لا يصلح مؤقّت يومي متكرّر.
 * الحل: نجدول إشعارات من نوع DATE لعدة أيام مقدّماً، ونعيد بناء
 * الجدول كلّما فُتح التطبيق أو تغيّرت الإعدادات أو الموقع.
 */

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import {
  PRAYER_KEYS,
  PRAYER_META,
  WIRD_IDS,
  WIRD_META,
  type PrayerKey,
  type SavedLocation,
  type Settings,
} from './settings';
import { computeSchedule } from './prayer';

/** أقصى عدد أيام تُجدول مسبقاً */
const MAX_DAYS = 7;

/**
 * سقف الإشعارات المجدولة. iOS يرفض ما زاد عن ٦٤ إشعاراً بصمت،
 * فنبقى دونه بهامش أمان.
 */
const MAX_SCHEDULED = 58;

export const ADHAN_CHANNEL = 'prayer-adhan';
export const REMINDER_CHANNEL = 'prayer-reminder';
export const WIRD_CHANNEL = 'daily-wird';

/**
 * عدد الأيام التي يمكن تغطيتها ضمن السقف.
 *
 * كلّما فعّل المستخدم أوراداً أو تنبيهات مسبقة زاد استهلاك اليوم الواحد،
 * فنقلّص المدى بدل أن يقتطع النظام إشعارات بصمت.
 */
function daysWithinBudget(settings: Settings): number {
  const prayers = PRAYER_KEYS.filter((k) => settings.notifications[k]).length;
  const wirds = WIRD_IDS.filter((id) => settings.wird[id].enabled).length;
  const perDay = prayers * (settings.reminderMinutes > 0 ? 2 : 1) + wirds;

  if (perDay === 0) return MAX_DAYS;
  return Math.max(1, Math.min(MAX_DAYS, Math.floor(MAX_SCHEDULED / perDay)));
}

/**
 * الإشعارات المجدولة غير مدعومة على الويب.
 * معاينة المتصفّح تعرض الواجهة فقط، فنتخطّى الجدولة بدل أن نرمي خطأ.
 */
const SUPPORTED = Platform.OS !== 'web';

/** كيف تُعرض الإشعارات والتطبيق مفتوح */
if (SUPPORTED) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

/** نصّ الإشعار لكل وقت */
function notificationText(key: PrayerKey): { title: string; body: string } {
  if (key === 'sunrise') {
    return { title: 'الشروق', body: 'انتهى وقت صلاة الفجر' };
  }

  const name = PRAYER_META[key].name;
  return {
    title: `حان وقت صلاة ${name}`,
    body: key === 'fajr' ? 'الصلاة خيرٌ من النوم' : 'حيَّ على الصلاة، حيَّ على الفلاح',
  };
}

function reminderText(key: PrayerKey, minutes: number): { title: string; body: string } {
  const name = PRAYER_META[key].name;
  const unit = minutes === 1 ? 'دقيقة واحدة' : minutes === 2 ? 'دقيقتان' : `${minutes} دقائق`;
  return {
    title: `اقترب وقت ${key === 'sunrise' ? 'الشروق' : `صلاة ${name}`}`,
    body: `تبقّى ${unit}`,
  };
}

/** ينشئ قنوات Android — بلا قناة لا تظهر الإشعارات على أندرويد ٨+ */
export async function setupChannels(): Promise<void> {
  if (!SUPPORTED || Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync(ADHAN_CHANNEL, {
    name: 'الأذان',
    description: 'إشعار عند دخول وقت كل صلاة',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 400, 200, 400],
    lightColor: '#E3BE55',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });

  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL, {
    name: 'التنبيه المسبق',
    description: 'تنبيه قبل دخول وقت الصلاة بعدد دقائق',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250],
    lightColor: '#C7CBD1',
  });

  await Notifications.setNotificationChannelAsync(WIRD_CHANNEL, {
    name: 'الأوراد اليومية',
    description: 'أذكار الصباح والمساء وورد القرآن والتسبيح',
    importance: Notifications.AndroidImportance.DEFAULT,
    vibrationPattern: [0, 200],
    lightColor: '#C7CBD1',
  });
}

export type PermissionState = 'granted' | 'denied' | 'undetermined';

export async function getPermissionState(): Promise<PermissionState> {
  if (!SUPPORTED) return 'undetermined';
  const { status } = await Notifications.getPermissionsAsync();
  if (status === Notifications.PermissionStatus.GRANTED) return 'granted';
  if (status === Notifications.PermissionStatus.DENIED) return 'denied';
  return 'undetermined';
}

export async function requestPermission(): Promise<PermissionState> {
  if (!SUPPORTED) return 'undetermined';
  const { status } = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: false, allowSound: true },
  });

  if (status === Notifications.PermissionStatus.GRANTED) return 'granted';
  if (status === Notifications.PermissionStatus.DENIED) return 'denied';
  return 'undetermined';
}

export async function cancelAll(): Promise<void> {
  if (!SUPPORTED) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}

interface PlannedNotification {
  date: Date;
  title: string;
  body: string;
  channelId: string;
  data: { key: string; kind: 'adhan' | 'reminder' | 'wird' };
}

/**
 * يبني قائمة الإشعارات المطلوبة مرتّبةً زمنياً.
 * منفصلة عن الجدولة الفعلية لتكون قابلة للاختبار والمعاينة.
 */
export function planNotifications(
  location: SavedLocation,
  settings: Settings,
  now: Date,
): PlannedNotification[] {
  const days = computeSchedule(location, settings, now, daysWithinBudget(settings));
  const planned: PlannedNotification[] = [];

  for (const day of days) {
    // ── الأذان والتنبيه المسبق
    for (const entry of day.entries) {
      if (!settings.notifications[entry.key]) continue;
      // الأوقات التي مضت اليوم لا تُجدول
      if (entry.time.getTime() <= now.getTime()) continue;

      planned.push({
        date: entry.time,
        ...notificationText(entry.key),
        channelId: ADHAN_CHANNEL,
        data: { key: entry.key, kind: 'adhan' },
      });

      if (settings.reminderMinutes > 0) {
        const reminderAt = new Date(entry.time.getTime() - settings.reminderMinutes * 60_000);
        if (reminderAt.getTime() > now.getTime()) {
          planned.push({
            date: reminderAt,
            ...reminderText(entry.key, settings.reminderMinutes),
            channelId: REMINDER_CHANNEL,
            data: { key: entry.key, kind: 'reminder' },
          });
        }
      }
    }

    // ── الأوراد اليومية، محسوبة من وقت الصلاة المرجعي لذلك اليوم
    for (const id of WIRD_IDS) {
      const wird = settings.wird[id];
      if (!wird.enabled) continue;

      const anchor = day.entries.find((e) => e.key === wird.anchor);
      if (!anchor) continue;

      const at = new Date(anchor.time.getTime() + wird.offsetMinutes * 60_000);
      if (at.getTime() <= now.getTime()) continue;

      const meta = WIRD_META[id];
      planned.push({
        date: at,
        title: meta.title,
        body: meta.body,
        channelId: WIRD_CHANNEL,
        data: { key: id, kind: 'wird' },
      });
    }
  }

  planned.sort((a, b) => a.date.getTime() - b.date.getTime());

  // الأقرب زمنياً أولى بالبقاء عند بلوغ السقف
  return planned.slice(0, MAX_SCHEDULED);
}

export interface ScheduleOutcome {
  scheduled: number;
  /** آخر لحظة يغطّيها الجدول الحالي */
  coversUntil: Date | null;
  /** true إذا اقتُطع الجدول بسبب سقف النظام */
  truncated: boolean;
}

/**
 * يعيد بناء جدول الإشعارات من الصفر.
 * الإلغاء الكامل قبل الجدولة يمنع تراكم إشعارات قديمة بمواقيت خاطئة
 * بعد تغيير الموقع أو طريقة الحساب.
 */
export async function rescheduleAll(
  location: SavedLocation | null,
  settings: Settings,
  now: Date = new Date(),
): Promise<ScheduleOutcome> {
  if (!SUPPORTED) return { scheduled: 0, coversUntil: null, truncated: false };

  await cancelAll();

  if (!location) {
    return { scheduled: 0, coversUntil: null, truncated: false };
  }

  const permission = await getPermissionState();
  if (permission !== 'granted') {
    return { scheduled: 0, coversUntil: null, truncated: false };
  }

  await setupChannels();

  const planned = planNotifications(location, settings, now);

  for (const item of planned) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: item.title,
        body: item.body,
        sound: true,
        data: item.data,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: item.date,
        channelId: item.channelId,
      },
    });
  }

  const total = countRequested(location, settings, now);

  return {
    scheduled: planned.length,
    coversUntil: planned.length > 0 ? planned[planned.length - 1].date : null,
    truncated: total > planned.length,
  };
}

/** العدد المطلوب قبل الاقتطاع — لمعرفة إن كنّا بلغنا سقف النظام */
function countRequested(location: SavedLocation, settings: Settings, now: Date): number {
  const days = computeSchedule(location, settings, now, daysWithinBudget(settings));
  let count = 0;

  for (const day of days) {
    for (const entry of day.entries) {
      if (!settings.notifications[entry.key]) continue;
      if (entry.time.getTime() <= now.getTime()) continue;
      count += 1;
      if (settings.reminderMinutes > 0) count += 1;
    }
    for (const id of WIRD_IDS) {
      if (!settings.wird[id].enabled) continue;
      const anchor = day.entries.find((e) => e.key === settings.wird[id].anchor);
      if (!anchor) continue;
      const at = anchor.time.getTime() + settings.wird[id].offsetMinutes * 60_000;
      if (at > now.getTime()) count += 1;
    }
  }

  return count;
}

/** يعرض إشعاراً فورياً — لتجربة الصوت والشكل من شاشة الإعدادات */
export async function sendTestNotification(): Promise<void> {
  if (!SUPPORTED) return;
  await setupChannels();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'تجربة الإشعار',
      body: 'هكذا سيصلك تنبيه الأذان في وقته.',
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
      channelId: ADHAN_CHANNEL,
    },
  });
}

export async function countScheduled(): Promise<number> {
  if (!SUPPORTED) return 0;
  const all = await Notifications.getAllScheduledNotificationsAsync();
  return all.length;
}
