import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

import { useApp } from '../state/AppContext';
import { radius, spacing } from '../theme';
import { AppText, rtlRow } from './AppText';

export type TabKey = 'times' | 'quran' | 'adhkar' | 'duas' | 'settings';

export interface TabDefinition {
  key: TabKey;
  label: string;
  glyph: string;
}

export const TABS: TabDefinition[] = [
  { key: 'times', label: 'المواقيت', glyph: '🕌' },
  { key: 'quran', label: 'المصحف', glyph: '📖' },
  { key: 'adhkar', label: 'الأذكار', glyph: '📿' },
  { key: 'duas', label: 'الأدعية', glyph: '🤲' },
  { key: 'settings', label: 'الإعدادات', glyph: '⚙︎' },
];

interface TabBarProps {
  active: TabKey;
  onChange: (key: TabKey) => void;
}

export function TabBar({ active, onChange }: TabBarProps) {
  const { theme } = useApp();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          flexDirection: rtlRow,
          paddingBottom: Math.max(insets.bottom, spacing.md),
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
            onPress={() => {
              if (isActive) return;
              void Haptics.selectionAsync();
              onChange(tab.key);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
          >
            <View
              style={[
                styles.pill,
                isActive && { backgroundColor: theme.accentSoft },
              ]}
            >
              <AppText variant="body" color={isActive ? theme.accent : theme.textMuted}>
                {tab.glyph}
              </AppText>
            </View>
            <AppText variant="caption" color={isActive ? theme.accent : theme.textMuted}>
              {tab.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.sm,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  pressed: {
    opacity: 0.6,
  },
});
