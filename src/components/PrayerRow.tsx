import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';

import { useApp } from '../state/AppContext';
import { radius, spacing } from '../theme';
import { formatTimeParts } from '../lib/datetime';
import type { PrayerEntry } from '../lib/prayer';
import { AppText, rtlRow } from './AppText';
import { Icon } from './Icon';
import { TOUCH_TARGET } from './Controls';

interface PrayerRowProps {
  entry: PrayerEntry;
  /** الوقت الذي نحن فيه الآن — يُبرز صفّه */
  isCurrent: boolean;
  isNext: boolean;
  notificationOn: boolean;
  onToggleNotification: () => void;
  /** المنصّة تجدول التنبيهات فعلاً — وإلّا أخفينا مفتاح الإشعار */
  alertsSupported?: boolean;
}

export function PrayerRow({
  entry,
  isCurrent,
  isNext,
  notificationOn,
  onToggleNotification,
  alertsSupported = true,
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

  /** حالة الصفّ منطوقة لقارئ الشاشة، فلا يعتمد على الإبراز البصري */
  const state = isNext ? 'الصلاة القادمة' : isCurrent ? 'الوقت الحالي' : null;

  return (
    <View
      // الصفّ كلّه وحدة واحدة عند قارئ الشاشة: الاسم والوقت والحالة معاً
      accessible
      accessibilityRole="text"
      accessibilityLabel={
        `${entry.name}، ${formatTimeParts(entry.time, { use24h: settings.use24h, useArabicNumerals: false }).time}`
        + `${suffix ? ` ${suffix}` : ''}${state ? `، ${state}` : ''}`
      }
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
          <AppText variant={isNext ? 'subtitle' : 'body'} color={nameColor}>
            {entry.name}
          </AppText>
          {/* الحالة مكتوبة لا ملوّنة فقط */}
          {state ? (
            <AppText variant="caption" color={theme.accent}>
              {state}
            </AppText>
          ) : entry.note ? (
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

        {alertsSupported ? (
          <Pressable
            onPress={handleToggle}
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
            <Icon
              name={notificationOn ? 'bell' : 'bellOff'}
              size={17}
              color={notificationOn ? theme.accent : theme.textFaint}
            />
          </Pressable>
        ) : null}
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
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
