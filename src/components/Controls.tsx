/** عناصر تحكّم مشتركة لشاشة الإعدادات — كلّها بتخطيط RTL موحّد. */

import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import * as Haptics from 'expo-haptics';

import { useApp } from '../state/AppContext';
import { radius, spacing } from '../theme';
import { AppText, rtlRow } from './AppText';
import { Icon, type IconName } from './Icon';

/** أصغر هدف لمس مقبول — توصية إرشادات الوصول */
export const TOUCH_TARGET = 44;

// ────────────────────────────────────────────── صفّ إعداد

interface SettingRowProps {
  label: string;
  hint?: string;
  children?: React.ReactNode;
  onPress?: () => void;
  /** آخر صف في المجموعة لا يحتاج فاصلاً */
  last?: boolean;
}

export function SettingRow({ label, hint, children, onPress, last }: SettingRowProps) {
  const { theme } = useApp();

  const body = (
    <View
      style={[
        styles.row,
        { flexDirection: rtlRow },
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border },
      ]}
    >
      <View style={styles.rowText}>
        <AppText variant="subtitle" color={theme.text}>
          {label}
        </AppText>
        {hint ? (
          <AppText variant="caption" color={theme.textMuted}>
            {hint}
          </AppText>
        ) : null}
      </View>

      <View style={styles.rowControl}>{children}</View>
    </View>
  );

  if (!onPress) return body;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={hint ? `${label} — ${hint}` : label}
      style={({ pressed }) => (pressed ? styles.pressed : null)}
    >
      {body}
    </Pressable>
  );
}

// ────────────────────────────────────────────── مفتاح تشغيل

export function Toggle({
  value,
  onChange,
  label,
}: {
  value: boolean;
  onChange: (next: boolean) => void;
  /** ما الذي يتحكّم به المفتاح — بدونه ينطقه قارئ الشاشة «مفتاح» بلا معنى */
  label?: string;
}) {
  const { theme } = useApp();

  return (
    <Switch
      value={value}
      onValueChange={(next) => {
        void Haptics.selectionAsync();
        onChange(next);
      }}
      // لا نمرّر accessibilityRole ولا accessibilityState هنا: Switch يستهلك
      // accessibilityLabel ويضعه على <input> الحقيقي، ويسكب بقيّة الخصائص على
      // الغلاف الزخرفي. تمريرهما كان ينتج div[role=switch] ثانياً بلا اسم
      // يستقبل التركيز، فيقف عليه Tab وينطقه قارئ الشاشة «مفتاح» بلا معنى.
      // الـ input يحمل role=switch وحالة checked من نفسه.
      accessibilityLabel={label}
      trackColor={{ false: theme.border, true: theme.accent }}
      thumbColor={theme.name === 'dark' ? '#F4F7FD' : '#FFFFFF'}
      ios_backgroundColor={theme.border}
    />
  );
}

// ────────────────────────────────────────────── مُعدّل رقمي

interface StepperProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  /** تنسيق القيمة للعرض (مثلاً «+٣ د») */
  format: (value: number) => string;
  onChange: (next: number) => void;
  /** ما الذي يُعدَّل — يُقرأ في تسمية الأزرار لقارئ الشاشة */
  subject?: string;
}

export function Stepper({
  value,
  min,
  max,
  step = 1,
  format,
  onChange,
  subject,
}: StepperProps) {
  const { theme } = useApp();

  const apply = (delta: number) => {
    const next = Math.min(max, Math.max(min, value + delta));
    if (next === value) return;
    void Haptics.selectionAsync();
    onChange(next);
  };

  const button = (delta: number, disabled: boolean) => {
    const action = delta > 0 ? 'زيادة' : 'إنقاص';

    return (
      <Pressable
        onPress={() => apply(delta)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={subject ? `${action} ${subject}` : action}
        accessibilityState={{ disabled }}
        style={({ pressed }) => [
          styles.stepperButton,
          {
            borderColor: theme.border,
            backgroundColor: pressed ? theme.accentSoft : 'transparent',
            opacity: disabled ? 0.35 : 1,
          },
        ]}
      >
        <Icon name={delta > 0 ? 'plus' : 'minus'} size={17} color={theme.accent} />
      </Pressable>
    );
  };

  return (
    <View style={[styles.stepper, { flexDirection: rtlRow }]}>
      {button(-step, value <= min)}
      <View style={styles.stepperValue}>
        <AppText variant="label" color={theme.text} style={styles.stepperText}>
          {format(value)}
        </AppText>
      </View>
      {button(step, value >= max)}
    </View>
  );
}

// ────────────────────────────────────────────── مجموعة أزرار

interface SegmentedProps<T extends string> {
  value: T;
  options: { value: T; label: string }[];
  onChange: (next: T) => void;
}

export function Segmented<T extends string>({ value, options, onChange }: SegmentedProps<T>) {
  const { theme } = useApp();

  return (
    <View
      accessibilityRole="radiogroup"
      style={[
        styles.segmented,
        { flexDirection: rtlRow, backgroundColor: theme.border, borderColor: theme.border },
      ]}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => {
              void Haptics.selectionAsync();
              onChange(option.value);
            }}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: active, checked: active }}
            style={[
              styles.segment,
              active && { backgroundColor: theme.surfaceStrong },
              active && theme.name === 'light' && styles.segmentActiveLight,
            ]}
          >
            <AppText
              variant={active ? 'label' : 'caption'}
              color={active ? theme.accent : theme.textMuted}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

// ────────────────────────────────────────────── مجموعة قابلة للطي

interface CollapsibleProps {
  title: string;
  hint?: string;
  /** المجموعات الأساسية تُفتح ابتداءً، والمتقدّمة تبقى مطويّة */
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export function Collapsible({ title, hint, defaultOpen = false, children }: CollapsibleProps) {
  const { theme } = useApp();
  const [open, setOpen] = useState(defaultOpen);

  return (
    <View
      style={[
        styles.group,
        { backgroundColor: theme.surface, borderColor: theme.border },
        theme.shadow,
      ]}
    >
      <Pressable
        onPress={() => {
          void Haptics.selectionAsync();
          setOpen((v) => !v);
        }}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityHint={open ? 'اضغط لطيّ المجموعة' : 'اضغط لفتح المجموعة'}
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [
          styles.groupHead,
          { flexDirection: rtlRow },
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.rowText}>
          <AppText variant="subtitle" color={theme.text}>
            {title}
          </AppText>
          {hint ? (
            <AppText variant="caption" color={theme.textMuted}>
              {hint}
            </AppText>
          ) : null}
        </View>

        {/* السهم يدور مع الحالة، فالفتح مقروء بالشكل لا باللون */}
        <View style={open ? styles.chevronOpen : undefined}>
          <Icon name="chevronDown" size={20} color={theme.textMuted} />
        </View>
      </Pressable>

      {open ? (
        <View style={[styles.groupBody, { borderTopColor: theme.border }]}>{children}</View>
      ) : null}
    </View>
  );
}

// ────────────────────────────────────────────── قائمة اختيار منبثقة

export interface PickerOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

interface OptionPickerProps<T extends string> {
  title: string;
  value: T;
  options: PickerOption<T>[];
  onChange: (next: T) => void;
  children: (open: () => void, current: PickerOption<T> | undefined) => React.ReactNode;
}

export function OptionPicker<T extends string>({
  title,
  value,
  options,
  onChange,
  children,
}: OptionPickerProps<T>) {
  const { theme } = useApp();
  const [visible, setVisible] = useState(false);

  const current = options.find((o) => o.value === value);

  return (
    <>
      {children(() => setVisible(true), current)}

      <Modal
        visible={visible}
        animationType="slide"
        transparent
        onRequestClose={() => setVisible(false)}
      >
        {/* الخلفية تُغلق النافذة بالنقر — بلا دور تبقى div لا يصلها Tab */}
        <Pressable
          style={styles.backdrop}
          onPress={() => setVisible(false)}
          accessibilityRole="button"
          accessibilityLabel={`إغلاق ${title}`}
        />

        {/* الحاوية نافذة حوار مسمّاة: بدون الدور تُقرأ كصندوق بلا معنى
            ولا يعرف قارئ الشاشة أن ما خلفها محجوب */}
        <View
          role="dialog"
          aria-modal
          aria-label={title}
          style={[styles.sheet, { backgroundColor: theme.sheet }]}
        >
          <View style={[styles.handle, { backgroundColor: theme.border }]} />

          <AppText variant="title" color={theme.text} style={styles.sheetTitle}>
            {title}
          </AppText>

          <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheetContent}>
            {options.map((option) => {
              const active = option.value === value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    onChange(option.value);
                    setVisible(false);
                  }}
                  accessibilityRole="radio"
                  accessibilityLabel={option.hint ? `${option.label} — ${option.hint}` : option.label}
                  accessibilityState={{ selected: active, checked: active }}
                  style={({ pressed }) => [
                    styles.option,
                    { flexDirection: rtlRow, borderColor: theme.border },
                    active && { backgroundColor: theme.accentSoft, borderColor: theme.accent },
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.optionText}>
                    <AppText variant="subtitle" color={active ? theme.accent : theme.text}>
                      {option.label}
                    </AppText>
                    {option.hint ? (
                      <AppText variant="caption" color={theme.textMuted}>
                        {option.hint}
                      </AppText>
                    ) : null}
                  </View>

                  {active ? <Icon name="check" size={19} color={theme.accent} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

// ────────────────────────────────────────────── زرّ رئيسي

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost';
  disabled?: boolean;
  icon?: IconName;
  /** يملأ عرض حاويته — للأزرار الرئيسية على الهاتف */
  block?: boolean;
  accessibilityHint?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  icon,
  block,
  accessibilityHint,
}: ButtonProps) {
  const { theme } = useApp();
  const primary = variant === 'primary';

  return (
    <Pressable
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.button,
        { flexDirection: rtlRow },
        block && styles.buttonBlock,
        {
          backgroundColor: primary ? theme.accent : 'transparent',
          borderColor: primary ? theme.accent : theme.border,
          opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
        },
      ]}
    >
      {icon ? (
        <Icon name={icon} size={18} color={primary ? theme.onAccent : theme.text} />
      ) : null}
      <AppText variant="label" color={primary ? theme.onAccent : theme.text}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  rowText: {
    flex: 1,
  },
  rowControl: {
    alignItems: 'flex-start',
  },
  pressed: {
    opacity: 0.6,
  },
  stepper: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  stepperButton: {
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    minWidth: 62,
  },
  stepperText: {
    textAlign: 'center',
  },
  segmented: {
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 2,
    gap: 2,
  },
  segment: {
    paddingHorizontal: spacing.lg,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm - 2,
  },
  segmentActiveLight: {
    shadowColor: '#1E293B',
    shadowOpacity: 0.1,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '78%',
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: radius.pill,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  sheetTitle: {
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.sm,
  },
  sheetScroll: {
    flexGrow: 0,
  },
  sheetContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.sm,
  },
  option: {
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
  },
  optionText: {
    flex: 1,
  },
  button: {
    paddingHorizontal: spacing.xl,
    minHeight: TOUCH_TARGET,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  buttonBlock: {
    alignSelf: 'stretch',
  },
  group: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  groupHead: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    minHeight: 58,
    gap: spacing.md,
  },
  chevronOpen: {
    transform: [{ rotate: '180deg' }],
  },
  groupBody: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
