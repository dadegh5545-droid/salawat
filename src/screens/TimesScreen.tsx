import React, { useMemo } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '../state/AppContext';
import { useNow } from '../hooks/useNow';
import { spacing } from '../theme';
import { computeDayTimes, findCurrent, findUpcoming, periodProgress } from '../lib/prayer';
import { describeLocation } from '../lib/location';
import { formatGregorian, formatHijri, formatTime, weekdayName } from '../lib/datetime';
import { MADHAB_META, METHOD_META } from '../lib/settings';
import { AppText, rtlRow } from '../components/AppText';
import { Card } from '../components/Card';
import { Button } from '../components/Controls';
import { NextPrayerCard } from '../components/NextPrayerCard';
import { PrayerRow } from '../components/PrayerRow';

export function TimesScreen() {
  const {
    theme,
    settings,
    updateSettings,
    location,
    locationStatus,
    locationError,
    refreshLocation,
    notificationPermission,
    askNotificationPermission,
  } = useApp();

  const insets = useSafeAreaInsets();
  const now = useNow(1000);

  // إعادة الحساب مرة واحدة في الدقيقة تكفي للقائمة؛ العدّ التنازلي وحده
  // هو ما يحتاج تحديثاً كل ثانية، ويُحسب داخل البطاقة من `now`.
  const minuteKey = Math.floor(now.getTime() / 60_000);

  const day = useMemo(
    () => (location ? computeDayTimes(location, settings, now) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [location, settings, minuteKey],
  );

  const upcoming = useMemo(
    () => (location ? findUpcoming(location, settings, now) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [location, settings, minuteKey],
  );

  const current = useMemo(
    () => (location ? findCurrent(location, settings, now) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [location, settings, minuteKey],
  );

  const toggleNotification = (key: keyof typeof settings.notifications) => {
    updateSettings({
      notifications: { ...settings.notifications, [key]: !settings.notifications[key] },
    });
  };

  const timeOptions = {
    use24h: settings.use24h,
    useArabicNumerals: settings.useArabicNumerals,
  };

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.lg, paddingBottom: spacing.xxl * 3 },
      ]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={locationStatus === 'loading'}
          onRefresh={() => void refreshLocation()}
          tintColor={theme.accent}
          colors={[theme.accent]}
        />
      }
    >
      {/* ── رأس الشاشة: التاريخ والموقع */}
      <View style={styles.header}>
        <AppText variant="caption" color={theme.textMuted}>
          {weekdayName(now)}
        </AppText>
        <AppText variant="title" color={theme.text}>
          {formatHijri(now, settings.hijriOffset, settings.useArabicNumerals)}
        </AppText>
        <AppText variant="caption" color={theme.textMuted}>
          {formatGregorian(now, settings.useArabicNumerals)}
        </AppText>

        {location ? (
          <View style={[styles.locationRow, { flexDirection: rtlRow }]}>
            <AppText variant="caption" color={theme.accent}>
              ◉ {describeLocation(location, settings.useArabicNumerals)}
            </AppText>
          </View>
        ) : null}
      </View>

      {/* ── لا يوجد موقع بعد */}
      {!location ? (
        <Card>
          <AppText variant="subtitle" color={theme.text}>
            حدّد موقعك أوّلاً
          </AppText>
          <AppText variant="body" color={theme.textMuted} style={styles.paragraph}>
            {locationError ??
              'تُحسب المواقيت من إحداثيات مكانك مباشرةً على جهازك، بلا إنترنت وبلا إرسال أي بيانات.'}
          </AppText>
          <View style={styles.actionRow}>
            {locationStatus === 'loading' ? (
              <ActivityIndicator color={theme.accent} />
            ) : (
              <Button label="تحديد موقعي" onPress={() => void refreshLocation()} />
            )}
          </View>
        </Card>
      ) : null}

      {/* ── الصلاة القادمة */}
      {upcoming ? (
        <NextPrayerCard
          upcoming={upcoming}
          progress={periodProgress(upcoming, now)}
          now={now}
        />
      ) : null}

      {/* ── تنبيه الإذن */}
      {location && notificationPermission !== 'granted' ? (
        <Card>
          <AppText variant="subtitle" color={theme.text}>
            الإشعارات غير مفعّلة
          </AppText>
          <AppText variant="body" color={theme.textMuted} style={styles.paragraph}>
            {notificationPermission === 'denied'
              ? 'رُفض إذن الإشعارات. فعّله من إعدادات النظام ليصلك تنبيه كل صلاة في وقتها.'
              : 'اسمح بالإشعارات ليصلك تنبيه عند دخول وقت كل صلاة.'}
          </AppText>
          {notificationPermission !== 'denied' ? (
            <View style={styles.actionRow}>
              <Button label="السماح بالإشعارات" onPress={() => void askNotificationPermission()} />
            </View>
          ) : null}
        </Card>
      ) : null}

      {/* ── مواقيت اليوم */}
      {day ? (
        <Card title="مواقيت اليوم" padded={false} style={styles.listCard}>
          {day.entries.map((entry) => (
            <PrayerRow
              key={entry.key}
              entry={entry}
              isCurrent={current?.key === entry.key}
              isNext={upcoming?.entry.key === entry.key && !upcoming.tomorrow}
              notificationOn={settings.notifications[entry.key]}
              onToggleNotification={() => toggleNotification(entry.key)}
            />
          ))}
        </Card>
      ) : null}

      {/* ── أوقات قيام الليل */}
      {day ? (
        <Card title="قيام الليل">
          <View style={[styles.sunnahRow, { flexDirection: rtlRow }]}>
            <AppText variant="body" color={theme.textMuted}>
              منتصف الليل
            </AppText>
            <AppText variant="label" color={theme.text}>
              {formatTime(day.middleOfTheNight, timeOptions)}
            </AppText>
          </View>
          <View style={[styles.sunnahRow, { flexDirection: rtlRow }]}>
            <AppText variant="body" color={theme.textMuted}>
              الثلث الأخير
            </AppText>
            <AppText variant="label" color={theme.text}>
              {formatTime(day.lastThirdOfTheNight, timeOptions)}
            </AppText>
          </View>
          <AppText variant="caption" color={theme.textFaint} style={styles.paragraph}>
            محسوبة من غروب اليوم إلى فجر الغد.
          </AppText>
        </Card>
      ) : null}

      {location ? (
        <AppText variant="caption" color={theme.textFaint} style={styles.footer}>
          {METHOD_META[settings.method].name} · {MADHAB_META[settings.madhab].name}
          {'\n'}اسحب للأسفل لتحديث الموقع
        </AppText>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
  },
  header: {
    marginBottom: spacing.xl,
    alignItems: 'flex-end',
  },
  locationRow: {
    marginTop: spacing.sm,
    alignItems: 'center',
  },
  paragraph: {
    marginTop: spacing.sm,
  },
  actionRow: {
    marginTop: spacing.lg,
    alignItems: 'flex-end',
  },
  listCard: {
    paddingVertical: spacing.sm,
  },
  sunnahRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  footer: {
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});
