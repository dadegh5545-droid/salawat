/**
 * كشف ما تدعمه المنصّة فعلاً — لئلّا نَعِد المستخدم بما لا يقع.
 *
 * جدولة الإشعارات في expo-notifications تعمل على الجهاز الأصلي فقط.
 * على الويب لا نجدول شيئاً: المتصفّح لا ينفّذ جافاسكربت بعد إغلاق التبويب،
 * ومؤقّت داخل الصفحة يموت معها. تنبيه ويب دائم يحتاج Web Push مع خادم
 * يرسله، وهو ما لا يملكه تطبيق محلي بالكامل بلا خلفية.
 */

import { Platform } from 'react-native';

export type AlertSupport = 'full' | 'while-open' | 'none';

export interface Capabilities {
  /** مستوى دعم تنبيهات الصلاة على هذه المنصّة */
  alerts: AlertSupport;
  /** المنصّة ويب (متصفّح أو تطبيق مثبّت من المتصفّح) */
  isWeb: boolean;
  /** التطبيق يعمل مثبّتاً على الشاشة الرئيسية */
  isStandalone: boolean;
  /** متصفّح iOS — يشترط التثبيت قبل السماح بالإشعارات أصلاً */
  isIOSBrowser: boolean;
  /** المتصفّح يعرف Notification API */
  hasNotificationAPI: boolean;
  /** المتصفّح يعرف Service Worker — شرط أي إشعار خلفي */
  hasServiceWorker: boolean;
}

function detectStandalone(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;

  const displayMode = window.matchMedia?.('(display-mode: standalone)')?.matches ?? false;
  // Safari على iOS لا يدعم display-mode، ويعلن التثبيت بخاصية خاصّة به
  const iosStandalone = (window.navigator as { standalone?: boolean }).standalone === true;

  return displayMode || iosStandalone;
}

function detectIOSBrowser(): boolean {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return false;

  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua);
  // iPadOS الحديث يتنكّر في هيئة macOS، ونميّزه بوجود اللمس
  const isIPadOS = /Macintosh/.test(ua) && (navigator.maxTouchPoints ?? 0) > 1;

  return isIOS || isIPadOS;
}

export function getCapabilities(): Capabilities {
  const isWeb = Platform.OS === 'web';

  if (!isWeb) {
    return {
      alerts: 'full',
      isWeb: false,
      isStandalone: false,
      isIOSBrowser: false,
      hasNotificationAPI: true,
      hasServiceWorker: false,
    };
  }

  const hasNotificationAPI = typeof window !== 'undefined' && 'Notification' in window;
  const hasServiceWorker = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

  return {
    // على الويب لا نجدول شيئاً؛ أقصى ما يمكن تنبيهٌ والتطبيق مفتوح
    alerts: hasNotificationAPI ? 'while-open' : 'none',
    isWeb: true,
    isStandalone: detectStandalone(),
    isIOSBrowser: detectIOSBrowser(),
    hasNotificationAPI,
    hasServiceWorker,
  };
}

/** شرح صادق لحالة التنبيهات يُعرض للمستخدم كما هو */
export function describeAlertSupport(caps: Capabilities): {
  title: string;
  body: string;
  tone: 'ok' | 'limited' | 'none';
} {
  if (caps.alerts === 'full') {
    return {
      title: 'التنبيهات مدعومة',
      body: 'يُجدول تنبيه كل صلاة على جهازك مسبقاً، ويصلك في وقته وإن كان التطبيق مغلقاً.',
      tone: 'ok',
    };
  }

  if (caps.alerts === 'none') {
    return {
      title: 'التنبيهات غير مدعومة',
      body: 'متصفّحك لا يدعم الإشعارات. تبقى المواقيت كاملة أمامك داخل التطبيق.',
      tone: 'none',
    };
  }

  if (caps.isIOSBrowser && !caps.isStandalone) {
    return {
      title: 'التنبيهات محدودة',
      body:
        'على iPhone وiPad لا يسمح المتصفّح بالإشعارات إلّا بعد تثبيت التطبيق على الشاشة الرئيسية: '
        + 'من قائمة المشاركة اختر «إضافة إلى الشاشة الرئيسية». وحتى بعد التثبيت لا يصل التنبيه '
        + 'إلّا والتطبيق مفتوح.',
      tone: 'limited',
    };
  }

  return {
    title: 'التنبيهات محدودة',
    body:
      'في المتصفّح لا يصل التنبيه إلّا والتطبيق مفتوح — فالمتصفّح يوقف الصفحة عند إغلاقها. '
      + 'للتنبيه في وقته دائماً استخدم تطبيق أندرويد.',
    tone: 'limited',
  };
}
