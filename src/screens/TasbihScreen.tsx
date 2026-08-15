import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

import { useApp } from '../state/AppContext';
import { radius, spacing } from '../theme';
import { localizeDigits } from '../lib/datetime';
import { AppText, rtlRow } from '../components/AppText';

/** أذكار التسبيح المعتادة مع الهدف المعروف لكل منها */
const DHIKR_OPTIONS = [
  { text: 'سُبْحَانَ اللَّهِ', short: 'سبحان الله', target: 33 },
  { text: 'الْحَمْدُ لِلَّهِ', short: 'الحمد لله', target: 33 },
  { text: 'اللَّهُ أَكْبَرُ', short: 'الله أكبر', target: 34 },
  { text: 'لَا إِلَهَ إِلَّا اللَّهُ', short: 'التهليل', target: 100 },
  { text: 'أَسْتَغْفِرُ اللَّهَ', short: 'الاستغفار', target: 100 },
  { text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', short: 'التسبيح بحمده', target: 100 },
] as const;

/** اليوم بصيغة ثابتة لمقارنة التاريخ دون وقت */
function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function TasbihScreen({ onClose }: { onClose: () => void }) {
  const { theme, settings, updateSettings } = useApp();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [selected, setSelected] = useState(0);

  /**
   * حجم القرص محسوب من المساحة المتبقّية فعلاً بعد الرأس والشرائح والإحصاء،
   * لا من ارتفاع الشاشة كاملاً. القياس الثابت كان يفيض على الشاشات القصيرة،
   * والتوسيط يوزّع الفائض على الطرفين فيتراكب المحتوى فوق ما قبله.
   */
  const chromeHeight = insets.top + insets.bottom + 230;
  const available = Math.max(120, height - chromeHeight);
  const dialSize = Math.max(96, Math.min(190, width * 0.46, available * 0.62));

  /** الشاشات القصيرة لا تتسع للتلميح وشريط التقدّم معاً */
  const compact = available < 220;

  const dhikr = DHIKR_OPTIONS[selected];
  const digits = (v: number | string) => localizeDigits(String(v), settings.useArabicNumerals);

  // العدّاد يخصّ اليوم الجاري؛ يوم جديد يعني بداية جديدة
  const today = todayKey();
  const stored = settings.tasbih;
  const isToday = stored.date === today;
  const count = isToday ? stored.count : 0;
  const total = isToday ? stored.total : 0;

  const reached = count > 0 && count % dhikr.target === 0;
  const progress = (count % dhikr.target) / dhikr.target;

  const bump = () => {
    const next = count + 1;
    const hitTarget = next % dhikr.target === 0;

    void Haptics.impactAsync(
      hitTarget ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light,
    );

    updateSettings({ tasbih: { date: today, count: next, total: total + 1 } });
  };

  const reset = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    updateSettings({ tasbih: { date: today, count: 0, total } });
  };

  const rounds = useMemo(() => Math.floor(count / dhikr.target), [count, dhikr.target]);

  return (
    <View style={styles.flex}>
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + spacing.md, flexDirection: rtlRow, borderBottomColor: theme.border },
        ]}
      >
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="رجوع إلى الأذكار"
          style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
        >
          <AppText variant="label" color={theme.accent}>
            ‹ رجوع
          </AppText>
        </Pressable>

        <AppText variant="subtitle" color={theme.text} style={styles.headerTitle} heading={1}>
          المسبحة
        </AppText>

        <Pressable
          onPress={reset}
          accessibilityRole="button"
          accessibilityLabel="تصفير العدّاد"
          style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
        >
          <AppText variant="caption" color={theme.textMuted}>
            تصفير
          </AppText>
        </Pressable>
      </View>

      {/* ── اختيار الذكر: صفّ واحد يُمرَّر أفقياً، فلا يزحم الشاشة القصيرة */}
      <View style={styles.chipsWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.chips, { flexDirection: rtlRow }]}
        >
          {DHIKR_OPTIONS.map((option, index) => {
            const active = index === selected;
            return (
              <Pressable
                key={option.short}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setSelected(index);
                }}
                accessibilityRole="radio"
                accessibilityLabel={option.short}
                accessibilityState={{ selected: active, checked: active }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.accentSoft : 'transparent',
                    borderColor: active ? theme.accent : theme.border,
                  },
                ]}
              >
                <AppText
                  variant={active ? 'label' : 'caption'}
                  color={active ? theme.accent : theme.textMuted}
                >
                  {option.short}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* ── منطقة العدّ: كامل المساحة قابلة للضغط */}
      <Pressable
        onPress={bump}
        accessibilityRole="button"
        accessibilityLabel={`${dhikr.short}، العدّ ${count % dhikr.target} من ${dhikr.target}`}
        accessibilityHint="اضغط لزيادة العدّ"
        style={styles.counterArea}
      >
        <AppText
          variant="dhikr"
          color={theme.text}
          numberOfLines={2}
          style={[styles.dhikrText, { fontSize: dialSize * 0.13, lineHeight: dialSize * 0.24 }]}
        >
          {dhikr.text}
        </AppText>

        <View
          style={[
            styles.dial,
            {
              width: dialSize,
              height: dialSize,
              borderRadius: dialSize / 2,
              borderColor: reached ? theme.accent : theme.border,
              backgroundColor: reached ? theme.accentSoft : theme.surface,
            },
          ]}
        >
          <AppText
            variant="display"
            color={theme.text}
            style={[styles.count, { fontSize: dialSize * 0.3, lineHeight: dialSize * 0.38 }]}
          >
            {digits(count % dhikr.target === 0 && count > 0 ? dhikr.target : count % dhikr.target)}
          </AppText>
          <AppText variant="caption" color={theme.textMuted}>
            من {digits(dhikr.target)}
          </AppText>
        </View>

        <View style={[styles.track, { backgroundColor: theme.border, flexDirection: rtlRow }]}>
          <View
            style={[
              styles.bar,
              { backgroundColor: theme.accent, width: `${Math.round((reached ? 1 : progress) * 100)}%` },
            ]}
          />
        </View>

        {compact ? null : (
          <AppText variant="caption" color={theme.textFaint} style={styles.hint}>
            اضغط في أي مكان للعدّ
          </AppText>
        )}
      </Pressable>

      {/* ── إحصاء اليوم */}
      <View
        style={[
          styles.stats,
          {
            flexDirection: rtlRow,
            borderTopColor: theme.border,
            // مساحة لشريط التبويب فوق الحافة الآمنة
            paddingBottom: insets.bottom + 74,
          },
        ]}
      >
        <Stat label="الدورات" value={digits(rounds)} />
        <Stat label="الذكر الحالي" value={digits(count)} />
        <Stat label="مجموع اليوم" value={digits(total)} />
      </View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const { theme } = useApp();
  return (
    <View style={styles.stat}>
      <AppText variant="subtitle" color={theme.text} style={styles.statValue}>
        {value}
      </AppText>
      <AppText variant="caption" color={theme.textMuted} style={styles.statValue}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
  },
  headerButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  chipsWrap: {
    paddingTop: spacing.md,
  },
  chips: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  counterArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    gap: spacing.md,
    // يقصّ أي فائض بدل أن يتراكب على ما فوقه في الشاشات القصيرة
    overflow: 'hidden',
  },
  dhikrText: {
    textAlign: 'center',
  },
  dial: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: {
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  track: {
    width: '70%',
    height: 5,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  bar: {
    height: '100%',
    borderRadius: radius.pill,
  },
  hint: {
    textAlign: 'center',
  },
  stats: {
    justifyContent: 'space-around',
    paddingTop: spacing.lg,
    flexShrink: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
