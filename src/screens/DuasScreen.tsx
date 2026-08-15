import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '../state/AppContext';
import { bottomInset, centeredContent, useLayout } from '../lib/responsive';
import { radius, spacing } from '../theme';
import { ayahMark, localizeDigits } from '../lib/datetime';
import { getDuas, versesInRange, type Dua } from '../lib/content';
import { AppText, rtlRow } from '../components/AppText';

/**
 * الأدعية القرآنية. لا يُخزَّن نصّ أي دعاء هنا ولا في ملف البيانات —
 * يُقرأ من المصحف بمرجع الآيات وقت العرض، فيستحيل أن يختلف عن نصّه.
 */
export function DuasScreen() {
  const { theme, settings } = useApp();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const [expanded, setExpanded] = useState<string | null>(null);

  const duas = getDuas();
  const digits = (v: number | string) => localizeDigits(String(v), settings.useArabicNumerals);

  const keyOf = (d: Dua) => `${d.surah}:${d.from}-${d.to}`;

  const reference = (d: Dua) =>
    d.from === d.to
      ? `${d.surahName} · ${digits(d.from)}`
      : `${d.surahName} · ${digits(d.from)}-${digits(d.to)}`;

  return (
    <FlatList
      data={duas}
      keyExtractor={keyOf}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.lg, paddingBottom: bottomInset(layout, insets.bottom) },
      ]}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <>
          <AppText variant="title" color={theme.text} heading={1}>
            أدعية من القرآن
          </AppText>
          <AppText variant="caption" color={theme.textMuted} style={styles.intro}>
            {digits(duas.length)} دعاءً، نصّها مقروء من المصحف مباشرةً بمرجع آياتها.
          </AppText>
        </>
      }
      renderItem={({ item }) => {
        const key = keyOf(item);
        const isOpen = expanded === key;
        const verses = isOpen ? versesInRange(item.surah, item.from, item.to) : [];

        return (
          <Pressable
            onPress={() => setExpanded(isOpen ? null : key)}
            accessibilityRole="button"
            accessibilityLabel={`${item.title}، ${reference(item)}`}
            accessibilityHint={isOpen ? 'اضغط لإخفاء نصّ الدعاء' : 'اضغط لعرض نصّ الدعاء'}
            accessibilityState={{ expanded: isOpen }}
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: isOpen ? theme.accentSoft : theme.surface,
                borderColor: isOpen ? theme.accent : theme.border,
              },
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.cardHead, { flexDirection: rtlRow }]}>
              <AppText variant="subtitle" color={isOpen ? theme.accent : theme.text} style={styles.title}>
                {item.title}
              </AppText>
              <AppText variant="caption" color={theme.textMuted}>
                {reference(item)}
              </AppText>
            </View>

            {isOpen ? (
              <View style={[styles.verses, { borderTopColor: theme.border }]}>
                {verses.map((v) => (
                  <AppText key={v.number} variant="dhikr" color={theme.text} style={styles.verse}>
                    {v.text}{' '}
                    <AppText variant="dhikr" color={theme.accent}>
                      {ayahMark(v.number)}
                    </AppText>
                  </AppText>
                ))}
              </View>
            ) : null}
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    ...centeredContent,
    paddingHorizontal: spacing.lg,
  },
  intro: {
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  card: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: spacing.sm,
  },
  cardHead: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  title: {
    flex: 1,
  },
  verses: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  verse: {
    marginBottom: spacing.sm,
  },
  pressed: {
    opacity: 0.6,
  },
});
