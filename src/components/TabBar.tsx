import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

import { useApp } from '../state/AppContext';
import { radius, spacing } from '../theme';
import { SIDEBAR_WIDTH, useLayout } from '../lib/responsive';
import { AppText, rtlRow } from './AppText';
import { Icon, type IconName } from './Icon';

export type TabKey = 'times' | 'quran' | 'adhkar' | 'duas' | 'settings';

export interface TabDefinition {
  key: TabKey;
  label: string;
  icon: IconName;
}

export const TABS: TabDefinition[] = [
  { key: 'times', label: 'المواقيت', icon: 'mosque' },
  { key: 'quran', label: 'المصحف', icon: 'book' },
  { key: 'adhkar', label: 'الأذكار', icon: 'beads' },
  { key: 'duas', label: 'الأدعية', icon: 'hands' },
  { key: 'settings', label: 'الإعدادات', icon: 'settings' },
];

/** أصغر هدف لمس مقبول — توصية إرشادات الوصول */
const TOUCH_TARGET = 44;

/**
 * `onKeyDown` يمرّره react-native-web إلى عنصر DOM، لكنه غير موجود في
 * أنواع Pressable الخاصة بـReact Native لأنه لا معنى له على الجهاز.
 * نمرّره عبر هذا الغلاف: يُجاهَل خارج الويب ولا يكسر النوع.
 */
type KeyHandler = (event: { nativeEvent: { key: string } }) => void;

function webKeyProps(onKeyDown: KeyHandler): Record<string, unknown> {
  return { onKeyDown };
}

interface TabBarProps {
  active: TabKey;
  onChange: (key: TabKey) => void;
}

export function TabBar({ active, onChange }: TabBarProps) {
  const layout = useLayout();
  return layout.sidebar ? (
    <Sidebar active={active} onChange={onChange} />
  ) : (
    <BottomBar active={active} onChange={onChange} />
  );
}

function useSelect(active: TabKey, onChange: (key: TabKey) => void) {
  return (key: TabKey) => {
    if (key === active) return;
    void Haptics.selectionAsync();
    onChange(key);
  };
}

/**
 * تنقّل شريط التبويب بالأسهم — ما يتوقّعه مستخدم لوحة المفاتيح من `tablist`.
 *
 * الاتجاه معكوس في الواجهة العربية: السهم الأيسر يتقدّم والأيمن يتراجع،
 * لأن التبويبات مرتّبة من اليمين. Home وEnd يقفزان للطرفين.
 */
function useArrowKeys(active: TabKey, onChange: (key: TabKey) => void) {
  const select = useSelect(active, onChange);

  return (event: { nativeEvent: { key: string } }) => {
    const key = event.nativeEvent?.key;
    const index = TABS.findIndex((t) => t.key === active);
    if (index === -1) return;

    let next = index;
    if (key === 'ArrowLeft' || key === 'ArrowDown') next = index + 1;
    else if (key === 'ArrowRight' || key === 'ArrowUp') next = index - 1;
    else if (key === 'Home') next = 0;
    else if (key === 'End') next = TABS.length - 1;
    else return;

    // نلتفّ حول الطرفين بدل التوقّف عندهما
    next = (next + TABS.length) % TABS.length;
    select(TABS[next].key);
  };
}

// ────────────────────────────────────────────── شريط سفلي (هاتف وتابلت)

function BottomBar({ active, onChange }: TabBarProps) {
  const { theme } = useApp();
  const insets = useSafeAreaInsets();
  const select = useSelect(active, onChange);
  const onKeyDown = useArrowKeys(active, onChange);

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bottomBar,
        {
          flexDirection: rtlRow,
          paddingBottom: Math.max(insets.bottom, spacing.sm),
          backgroundColor: theme.bar,
          borderTopColor: theme.border,
        },
      ]}
    >
      {TABS.map((tab) => {
        const isActive = tab.key === active;

        return (
          <Pressable
            key={tab.key}
            onPress={() => select(tab.key)}
            {...webKeyProps(onKeyDown)}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: isActive }}
            // react-native-web لا يشتقّ aria-selected من accessibilityState،
            // وبدونه لا يعرف قارئ الشاشة أيّ تبويب مفتوح
            aria-selected={isActive}
            // النشط وحده في ترتيب Tab، والأسهم تتنقّل بينها — سلوك tablist المعتاد
            tabIndex={isActive ? 0 : -1}
            style={({ pressed }) => [styles.bottomTab, pressed && styles.pressed]}
          >
            <View
              style={[
                styles.pill,
                // الحالة النشطة لا تُميَّز باللون وحده: خلفية وأيقونة ممتلئة معاً
                isActive && { backgroundColor: theme.accentSoft },
              ]}
            >
              <Icon
                name={tab.icon}
                size={21}
                color={isActive ? theme.accent : theme.textMuted}
              />
            </View>
            <AppText
              variant="caption"
              color={isActive ? theme.accent : theme.textMuted}
              style={isActive ? styles.activeLabel : undefined}
            >
              {tab.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

// ────────────────────────────────────────────── شريط جانبي (كمبيوتر)

function Sidebar({ active, onChange }: TabBarProps) {
  const { theme } = useApp();
  const insets = useSafeAreaInsets();
  const select = useSelect(active, onChange);
  const onKeyDown = useArrowKeys(active, onChange);

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.sidebar,
        {
          paddingTop: insets.top + spacing.xl,
          paddingBottom: insets.bottom + spacing.lg,
          backgroundColor: theme.bar,
          borderStartColor: theme.border,
        },
      ]}
    >
      <View style={styles.brand}>
        <AppText variant="title" color={theme.text}>
          صلاتي
        </AppText>
        <AppText variant="caption" color={theme.textFaint}>
          مواقيت ومصحف وأذكار
        </AppText>
      </View>

      {TABS.map((tab) => {
        const isActive = tab.key === active;

        return (
          <Pressable
            key={tab.key}
            onPress={() => select(tab.key)}
            {...webKeyProps(onKeyDown)}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: isActive }}
            // react-native-web لا يشتقّ aria-selected من accessibilityState،
            // وبدونه لا يعرف قارئ الشاشة أيّ تبويب مفتوح
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            style={({ pressed }) => [
              styles.sidebarTab,
              { flexDirection: rtlRow },
              isActive && { backgroundColor: theme.accentSoft },
              pressed && styles.pressed,
            ]}
          >
            {/* شريط رفيع عند الحافّة يعلن النشط بالشكل لا باللون فقط */}
            <View
              style={[
                styles.marker,
                { backgroundColor: isActive ? theme.accent : 'transparent' },
              ]}
            />
            <Icon
              name={tab.icon}
              size={20}
              color={isActive ? theme.accent : theme.textMuted}
            />
            <AppText
              variant={isActive ? 'label' : 'body'}
              color={isActive ? theme.accent : theme.textMuted}
            >
              {tab.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.sm,
  },
  bottomTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: TOUCH_TARGET,
  },
  pill: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  activeLabel: {
    // وزن أثقل يفرّق النشط عمّن حوله دون الاتّكال على اللون
    fontWeight: Platform.OS === 'web' ? '700' : undefined,
  },
  sidebar: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    insetInlineStart: 0,
    width: SIDEBAR_WIDTH,
    borderStartWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    gap: spacing.xs,
  },
  brand: {
    alignItems: 'flex-end',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xl,
  },
  sidebarTab: {
    alignItems: 'center',
    gap: spacing.md,
    minHeight: TOUCH_TARGET,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  marker: {
    width: 3,
    height: 20,
    borderRadius: 2,
  },
  pressed: {
    opacity: 0.6,
  },
});
