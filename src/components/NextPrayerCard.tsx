import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { useApp } from '../state/AppContext';
import { radius, spacing } from '../theme';
import { formatCountdown, formatTimeParts } from '../lib/datetime';
import type { UpcomingPrayer } from '../lib/prayer';
import { AppText, rtlRow } from './AppText';

interface NextPrayerCardProps {
  upcoming: UpcomingPrayer;
  /** نسبة تقدّم الفترة الحالية بين ٠ و١ */
  progress: number;
  now: Date;
}

export function NextPrayerCard({ upcoming, progress, now }: NextPrayerCardProps) {
  const { theme, settings } = useApp();
  const { entry, previous, tomorrow } = upcoming;

  const remaining = entry.time.getTime() - now.getTime();
  const { time, suffix } = formatTimeParts(entry.time, {
    use24h: settings.use24h,
    useArabicNumerals: settings.useArabicNumerals,
  });

  const heading = entry.isPrayer ? 'الصلاة القادمة' : 'الوقت القادم';
  const countdownLabel = entry.isPrayer ? 'متبقٍ على الأذان' : 'متبقٍ على الشروق';

  return (
    <View style={[styles.container, { borderColor: theme.border }, theme.shadow]}>
      <LinearGradient
        colors={theme.heroTint}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.fill, { backgroundColor: theme.surface }]}
      />

      <View style={styles.content}>
        <View style={[styles.headerRow, { flexDirection: rtlRow }]}>
          <AppText variant="label" color={theme.textMuted}>
            {heading}
          </AppText>
          {tomorrow ? (
            <View style={[styles.badge, { backgroundColor: theme.accentSoft }]}>
              <AppText variant="caption" color={theme.accent}>
                غداً
              </AppText>
            </View>
          ) : null}
        </View>

        <View style={[styles.nameRow, { flexDirection: rtlRow }]}>
          <AppText variant="title" color={theme.text}>
            {entry.name}
          </AppText>
          <View style={[styles.timeRow, { flexDirection: rtlRow }]}>
            <AppText variant="title" color={theme.accent}>
              {time}
            </AppText>
            {suffix ? (
              <AppText variant="label" color={theme.accent} style={styles.suffix}>
                {suffix}
              </AppText>
            ) : null}
          </View>
        </View>

        <View style={styles.countdownBlock}>
          <AppText variant="mono" color={theme.text} style={styles.countdown}>
            {formatCountdown(remaining, settings.useArabicNumerals)}
          </AppText>
          <AppText variant="caption" color={theme.textMuted} style={styles.center}>
            {countdownLabel}
          </AppText>
        </View>

        <View style={styles.progressBlock}>
          {/* الاتجاه معكوس ليمتلئ الشريط من اليمين لليسار */}
          <View style={[styles.track, { backgroundColor: theme.border, flexDirection: rtlRow }]}>
            <View
              style={[
                styles.bar,
                { backgroundColor: theme.accent, width: `${Math.round(progress * 100)}%` },
              ]}
            />
          </View>

          <View style={[styles.progressLabels, { flexDirection: rtlRow }]}>
            <AppText variant="caption" color={theme.textMuted}>
              {previous ? previous.name : '—'}
            </AppText>
            <AppText variant="caption" color={theme.textMuted}>
              {entry.name}
            </AppText>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  content: {
    padding: spacing.xl,
  },
  headerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  nameRow: {
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  timeRow: {
    alignItems: 'baseline',
  },
  suffix: {
    marginHorizontal: spacing.xs,
  },
  countdownBlock: {
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  countdown: {
    textAlign: 'center',
  },
  center: {
    textAlign: 'center',
  },
  progressBlock: {
    marginTop: spacing.lg,
  },
  track: {
    height: 6,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  bar: {
    height: '100%',
    borderRadius: radius.pill,
  },
  progressLabels: {
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
});
