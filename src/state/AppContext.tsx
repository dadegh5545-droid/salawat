/**
 * الحالة المركزية: الإعدادات، الموقع، الثيم، وإعادة جدولة الإشعارات.
 * كل تغيير في الإعدادات أو الموقع يُعيد بناء جدول الإشعارات تلقائياً.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, useColorScheme, type AppStateStatus } from 'react-native';

import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  type SavedLocation,
  type Settings,
} from '../lib/settings';
import {
  buildCityLocation,
  buildManualLocation,
  detectLocation,
  locationErrorMessage,
} from '../lib/location';
import type { City } from '../lib/cities';
import {
  getPermissionState,
  requestPermission,
  rescheduleAll,
  setupChannels,
  type PermissionState,
  type ScheduleOutcome,
} from '../lib/notifications';
import { getCapabilities, type Capabilities } from '../lib/capabilities';
import { themes, type Theme } from '../theme';

export type LocationStatus = 'idle' | 'loading' | 'error';

interface AppValue {
  /** false حتى تُقرأ الإعدادات من التخزين — نمنع وميض الحالة الافتراضية */
  ready: boolean;
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  theme: Theme;

  location: SavedLocation | null;
  locationStatus: LocationStatus;
  locationError: string | null;
  refreshLocation: () => Promise<void>;
  setManualLocation: (latitude: number, longitude: number) => Promise<void>;
  setCityLocation: (city: City) => void;

  notificationPermission: PermissionState;
  askNotificationPermission: () => Promise<void>;
  scheduleInfo: ScheduleOutcome | null;

  /** ما تدعمه هذه المنصّة فعلاً من تنبيهات */
  capabilities: Capabilities;
}

const AppContext = createContext<AppValue | null>(null);

/** يجمع الحقول التي تؤثّر على المواقيت والإشعارات في بصمة واحدة */
function scheduleSignature(settings: Settings, location: SavedLocation | null): string {
  return JSON.stringify({
    method: settings.method,
    madhab: settings.madhab,
    adjustments: settings.adjustments,
    notifications: settings.notifications,
    reminderMinutes: settings.reminderMinutes,
    latitude: location?.latitude ?? null,
    longitude: location?.longitude ?? null,
  });
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();

  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('idle');
  const [locationError, setLocationError] = useState<string | null>(null);
  const [notificationPermission, setNotificationPermission] =
    useState<PermissionState>('undetermined');
  const [scheduleInfo, setScheduleInfo] = useState<ScheduleOutcome | null>(null);

  const location = settings.location;

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((current) => {
      const next = { ...current, ...patch };
      void saveSettings(next);
      return next;
    });
  }, []);

  const detectAndStore = useCallback(async () => {
    setLocationStatus('loading');
    setLocationError(null);

    const result = await detectLocation();

    if (!result.ok) {
      setLocationStatus('error');
      setLocationError(locationErrorMessage(result.error));
      return;
    }

    setLocationStatus('idle');
    setSettings((current) => {
      const next = { ...current, location: result.location };
      void saveSettings(next);
      return next;
    });
  }, []);

  const setManualLocation = useCallback(async (latitude: number, longitude: number) => {
    setLocationStatus('loading');
    setLocationError(null);

    const manual = await buildManualLocation(latitude, longitude);

    setLocationStatus('idle');
    setSettings((current) => {
      const next = { ...current, location: manual };
      void saveSettings(next);
      return next;
    });
  }, []);

  /** اختيار مدينة من القائمة — فوري بلا شبكة ولا إذن */
  const setCityLocation = useCallback((city: City) => {
    setLocationStatus('idle');
    setLocationError(null);
    setSettings((current) => {
      const next = { ...current, location: buildCityLocation(city) };
      void saveSettings(next);
      return next;
    });
  }, []);

  const askNotificationPermission = useCallback(async () => {
    const state = await requestPermission();
    setNotificationPermission(state);
  }, []);

  // ── الإقلاع: قراءة الإعدادات، حالة الإذن، وتحديد الموقع أول مرة
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const stored = await loadSettings();
      const permission = await getPermissionState();

      if (cancelled) return;

      setSettings(stored);
      setNotificationPermission(permission);
      setReady(true);

      await setupChannels();

      // أول تشغيل بلا موقع محفوظ — نطلبه مباشرة
      if (!stored.location) {
        void detectAndStore();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [detectAndStore]);

  // ── إعادة الجدولة عند تغيّر ما يؤثّر عليها، مع تأخير يمنع التكرار
  //    أثناء تحريك المستخدم للخيارات بسرعة
  const signature = scheduleSignature(settings, location);
  const rescheduleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!ready) return;

    if (rescheduleTimer.current) clearTimeout(rescheduleTimer.current);

    rescheduleTimer.current = setTimeout(() => {
      void rescheduleAll(location, settings).then(setScheduleInfo);
    }, 600);

    return () => {
      if (rescheduleTimer.current) clearTimeout(rescheduleTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, ready, notificationPermission]);

  // ── عند العودة للتطبيق: نجدّد الجدول ليغطّي أياماً جديدة ونراجع الإذن
  useEffect(() => {
    const handle = async (state: AppStateStatus) => {
      if (state !== 'active' || !ready) return;

      const permission = await getPermissionState();
      setNotificationPermission(permission);

      if (permission === 'granted' && location) {
        setScheduleInfo(await rescheduleAll(location, settings));
      }
    };

    const subscription = AppState.addEventListener('change', handle);
    return () => subscription.remove();
  }, [ready, location, settings]);

  const theme = useMemo<Theme>(() => {
    if (settings.themePreference === 'system') {
      return systemScheme === 'light' ? themes.light : themes.dark;
    }
    return themes[settings.themePreference];
  }, [settings.themePreference, systemScheme]);

  // إمكانيات المنصّة ثابتة طوال الجلسة عدا حالة التثبيت، وهي تتغيّر
  // بإعادة فتح التطبيق لا داخله — فالقراءة مرّة واحدة تكفي
  const capabilities = useMemo(() => getCapabilities(), []);

  const value = useMemo<AppValue>(
    () => ({
      ready,
      settings,
      updateSettings,
      theme,
      location,
      locationStatus,
      locationError,
      refreshLocation: detectAndStore,
      setManualLocation,
      setCityLocation,
      notificationPermission,
      askNotificationPermission,
      scheduleInfo,
      capabilities,
    }),
    [
      ready,
      settings,
      updateSettings,
      theme,
      location,
      locationStatus,
      locationError,
      detectAndStore,
      setManualLocation,
      setCityLocation,
      notificationPermission,
      askNotificationPermission,
      scheduleInfo,
      capabilities,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp يجب أن يُستدعى داخل AppProvider');
  return value;
}
