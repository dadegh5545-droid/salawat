/** عناصر تحكّم مشتركة لشاشة الإعدادات — كلّها بتخطيط RTL موحّد. */

import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import * as Haptics from 'expo-haptics';

import { useApp } from '../state/AppContext';
import { radius, spacing } from '../theme';
import { AppText, rtlRow } from './AppText';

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
    <Pressable onPress={onPress} style={({ pressed }) => (pressed ? styles.pressed : null)}>
      {body}
    </Pressable>
  );
}

// ────────────────────────────────────────────── مفتاح تشغيل

export function Toggle({
  value,
  onChange,
}: {
  value: boolean;
  onChange: (next: boolean) => void;
}) {
  const { theme } = useApp();

  return (
    <Switch
      value={value}
      onValueChange={(next) => {
        void Haptics.selectionAsync();
        onChange(next);
      }}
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
}

export function Stepper({ value, min, max, step = 1, format, onChange }: StepperProps) {
  const { theme } = useApp();

  const apply = (delta: number) => {
    const next = Math.min(max, Math.max(min, value + delta));
    if (next === value) return;
    void Haptics.selectionAsync();
    onChange(next);
  };

  const button = (label: string, delta: number, disabled: boolean) => (
    <Pressable
      onPress={() => apply(delta)}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={delta > 0 ? 'زيادة' : 'إنقاص'}
      style={({ pressed }) => [
        styles.stepperButton,
        {
          borderColor: theme.border,
          backgroundColor: pressed ? theme.accentSoft : 'transparent',
          opacity: disabled ? 0.35 : 1,
        },
      ]}
    >
      <AppText variant="subtitle" color={theme.accent}>
        {label}
      </AppText>
    </Pressable>
  );

  return (
    <View style={[styles.stepper, { flexDirection: rtlRow }]}>
      {button('−', -step, value <= min)}
      <View style={styles.stepperValue}>
        <AppText variant="label" color={theme.text} style={styles.stepperText}>
          {format(value)}
        </AppText>
      </View>
      {button('+', step, value >= max)}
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
            style={[
              styles.segment,
              active && { backgroundColor: theme.surfaceStrong },
              active && theme.name === 'light' && styles.segmentActiveLight,
            ]}
          >
            <AppText variant="caption" color={active ? theme.accent : theme.textMuted}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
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
        <Pressable style={styles.backdrop} onPress={() => setVisible(false)} />

        <View style={[styles.sheet, { backgroundColor: theme.sheet }]}>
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

                  {active ? (
                    <AppText variant="subtitle" color={theme.accent}>
                      ✓
                    </AppText>
                  ) : null}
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
}

export function Button({ label, onPress, variant = 'primary', disabled }: ButtonProps) {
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
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: primary ? theme.accent : 'transparent',
          borderColor: primary ? theme.accent : theme.border,
          opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
        },
      ]}
    >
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
    width: 34,
    height: 34,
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
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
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
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
