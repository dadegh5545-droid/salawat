import { useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

/**
 * ساعة تتقدّم كل `intervalMs`.
 *
 * تتوقّف حين يذهب التطبيق للخلفية وتقفز للوقت الحقيقي عند العودة،
 * لأن المؤقّتات في الخلفية غير موثوقة وتترك العدّ التنازلي متأخّراً.
 */
export function useNow(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const start = () => {
      if (timer.current) return;
      setNow(new Date());
      timer.current = setInterval(() => setNow(new Date()), intervalMs);
    };

    const stop = () => {
      if (!timer.current) return;
      clearInterval(timer.current);
      timer.current = null;
    };

    const handleAppState = (state: AppStateStatus) => {
      if (state === 'active') start();
      else stop();
    };

    start();
    const subscription = AppState.addEventListener('change', handleAppState);

    return () => {
      stop();
      subscription.remove();
    };
  }, [intervalMs]);

  return now;
}
