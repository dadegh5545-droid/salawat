import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';

import { useApp } from '../state/AppContext';
import { radius, spacing } from '../theme';
import { formatTimeParts } from '../lib/datetime';
import type { PrayerEntry } from '../lib/prayer';
import { AppText, rtlRow } from './AppText';

interface PrayerRowProps {
  entry: PrayerEntry;
  /** الوقت الذي نحن فيه الآن — يُبرز صفّه */
  isCurrent: boolean;
  isNext: boolean;
  notificationOn: boolean;
  onToggleNotification: () => void;
}

export function PrayerRow({
  entry,
  isCurrent,
  isNext,
  notificationOn,
  onToggleNotification,
}: PrayerRowProps) {
  const { theme, settings } = useApp();

  const { time, suffix } = formatTimeParts(entry.time, {
    use24h: settings.use24h,
    useArabicNumerals: settings.useArabicNumerals,
  });

  const highlight = isNext || isCurrent;
  const nameColor = isNext ? theme.accent : theme.text;

  const handleToggle = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onToggleNotification();
  };

  return (
    <View
      style={[
        styles.row,
        { flexDirection: rtlRow },
        highlight && { backgroundColor: theme.accentSoft },
      ]}
    >
      <View style={[styles.nameBlock, { flexDirection: rtlRow }]}>
        <View
          style={[
            styles.dot,
            { backgroundColor: isNext ? theme.accent : 'transparent', borderColor: theme.border },
          ]}
        />
        <View>
          <AppText variant="subtitle" color={nameColor}>
            {entry.name}
          </AppText>
          {entry.note ? (
            <AppText variant="caption" color={theme.textFaint}>
              {entry.note}
            </AppText>
          ) : null}
        </View>
      </View>

      <View style={[styles.actions, { flexDirection: rtlRow }]}>
        <View style={[styles.timeBlock, { flexDirection: rtlRow }]}>
          <AppText variant="subtitle" color={highlight ? theme.text : theme.textMuted}>
            {time}
          </AppText>
          {suffix ? (
            <AppText variant="caption" color={theme.textMuted} style={styles.suffix}>
              {suffix}
            </AppText>
          ) : null}
        </View>

        <Pressable
          onPress={handleToggle}
          hitSlop={10}
          accessibilityRole="switch"
          accessibilityState={{ checked: notificationOn }}
          accessibilityLabel={`إشعار ${entry.name}`}
          style={({ pressed }) => [
            styles.bell,
            {
              backgroundColor: notificationOn ? theme.accentSoft : 'transparent',
              borderColor: notificationOn ? theme.accent : theme.border,
              opacity: pressed ? 0.6 : 1,
            },
          ]}
        >
          <AppText variant="caption" color={notificationOn ? theme.accent : theme.textFaint}>
            {notificationOn ? 'مُفعّل' : 'مُطفأ'}
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
  },
  nameBlock: {
    alignItems: 'center',
    gap: spacing.md,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: StyleSheet.hairlineWidth,
  },
  actions: {
    alignItems: 'center',
    gap: spacing.md,
  },
  timeBlock: {
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  suffix: {
    marginHorizontal: 1,
  },
  bell: {
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    minWidth: 54,
    alignItems: 'center',
  },
});
