import React, { useMemo } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '../state/AppContext';
import { useNow } from '../hooks/useNow';
import { spacing } from '../theme';
import { bottomInset, useLayout } from '../lib/responsive';
import { describeAlertSupport } from '../lib/capabilities';
import { computeDayTimes, findCurrent, findUpcoming, periodProgress } from '../lib/prayer';
import { describeLocation } from '../lib/location';
import { formatGregorian, formatHijri, formatTime, weekdayName } from '../lib/datetime';
import { MADHAB_META, METHOD_META, type SavedLocation } from '../lib/settings';
import { AppText, rtlRow } from '../components/AppText';
import { Card } from '../components/Card';
import { Button } from '../components/Controls';
import { Icon } from '../components/Icon';
import { NextPrayerCard } from '../components/NextPrayerCard';
import { PrayerRow } from '../components/PrayerRow';
import { WelcomeScreen } from './WelcomeScreen';

export function TimesScreen() {
  const { location } = useApp();

  // بلا موقع لا مواقيت ولا شيء يُعرض — فالترحيب هو الشاشة كلّها.
  // الفصل إلى مكوّنين يُبقي خطّافات المحتوى غير مشروطة.
  return location ? <TimesContent location={location} /> : <WelcomeScreen />;
}

function TimesContent({ location }: { location: SavedLocation }) {
  const {
    theme,
    settings,
    updateSettings,
    locationStatus,
    refreshLocation,
    notificationPermission,
    askNotificationPermission,
    capabilities,
  } = useApp();

  const insets = useSafeAreaInsets();
  const layout = useLayout();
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

  const support = describeAlertSupport(capabilities);

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + spacing.lg,
          paddingBottom: bottomInset(layout, insets.bottom),
        },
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
      <View style={[styles.column, { maxWidth: layout.contentWidth }]}>
        {/* ── رأس الشاشة: التاريخ والموقع */}
        <View style={styles.header}>
          <AppText variant="caption" color={theme.textMuted}>
            {weekdayName(now)}
          </AppText>
          <AppText
            variant="title"
            color={theme.text}
            accessibilityRole="header"
            accessibilityLabel={`التاريخ الهجري ${formatHijri(now, settings.hijriOffset, false)}`}
          >
            {formatHijri(now, settings.hijriOffset, settings.useArabicNumerals)}
          </AppText>
          <AppText variant="caption" color={theme.textMuted}>
            {formatGregorian(now, settings.useArabicNumerals)}
          </AppText>

          <View style={[styles.locationRow, { flexDirection: rtlRow }]}>
            <Icon name="location" size={14} color={theme.accent} />
            <AppText
              variant="caption"
              color={theme.accent}
              accessibilityLabel={`الموقع: ${describeLocation(location, false)}`}
            >
              {describeLocation(location, settings.useArabicNumerals)}
            </AppText>
          </View>
        </View>

        {/* ── الصلاة القادمة */}
        {upcoming ? (
          <NextPrayerCard
            upcoming={upcoming}
            progress={periodProgress(upcoming, now)}
            now={now}
          />
        ) : null}

        {/* ── حالة التنبيهات: ما تدعمه المنصّة فعلاً، لا وعداً عامّاً */}
        {capabilities.alerts !== 'full' ? (
          <Card>
            <View style={[styles.cardHead, { flexDirection: rtlRow }]}>
              <Icon name="bellOff" size={19} color={theme.textMuted} />
              <AppText variant="subtitle" color={theme.text}>
                {support.title}
              </AppText>
            </View>
            <AppText variant="body" color={theme.textMuted} style={styles.paragraph}>
              {support.body}
            </AppText>
          </Card>
        ) : notificationPermission !== 'granted' ? (
          <Card>
            <View style={[styles.cardHead, { flexDirection: rtlRow }]}>
              <Icon name="bell" size={19} color={theme.textMuted} />
              <AppText variant="subtitle" color={theme.text}>
                الإشعارات غير مفعّلة
              </AppText>
            </View>
            <AppText variant="body" color={theme.textMuted} style={styles.paragraph}>
              {notificationPermission === 'denied'
                ? 'رُفض إذن الإشعارات. فعّله من إعدادات النظام ليصلك تنبيه كل صلاة في وقتها.'
                : 'اسمح بالإشعارات ليصلك تنبيه عند دخول وقت كل صلاة.'}
            </AppText>
            {notificationPermission !== 'denied' ? (
              <View style={styles.actionRow}>
                <Button
                  label="السماح بالإشعارات"
                  icon="bell"
                  onPress={() => void askNotificationPermission()}
                />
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
                alertsSupported={capabilities.alerts === 'full'}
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

        <AppText variant="caption" color={theme.textFaint} style={styles.footer}>
          {METHOD_META[settings.method].name} · {MADHAB_META[settings.madhab].name}
          {'\n'}اسحب للأسفل لتحديث الموقع
        </AppText>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    // على الشاشات الكبيرة يبقى العمود في الوسط بدل أن يُمطّ
    alignItems: 'center',
  },
  column: {
    width: '100%',
  },
  header: {
    marginBottom: spacing.xl,
    alignItems: 'flex-end',
  },
  locationRow: {
    marginTop: spacing.sm,
    alignItems: 'center',
    gap: spacing.xs,
  },
  cardHead: {
    alignItems: 'center',
    gap: spacing.sm,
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
