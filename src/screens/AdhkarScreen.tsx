import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

import { useApp } from '../state/AppContext';
import { bottomInset, centeredContent, useLayout } from '../lib/responsive';
import { radius, spacing } from '../theme';
import { localizeDigits } from '../lib/datetime';
import { getAdhkar, type DhikrCategory, type DhikrChapter } from '../lib/content';
import { AppText, rtlRow } from '../components/AppText';
import { Icon } from '../components/Icon';
import { TasbihScreen } from './TasbihScreen';

export function AdhkarScreen() {
  const [category, setCategory] = useState<DhikrCategory | null>(null);
  const [chapter, setChapter] = useState<DhikrChapter | null>(null);
  const [tasbih, setTasbih] = useState(false);

  if (tasbih) return <TasbihScreen onClose={() => setTasbih(false)} />;
  if (chapter) return <DhikrList chapter={chapter} onClose={() => setChapter(null)} />;
  if (category)
    return (
      <ChapterList
        category={category}
        onOpen={setChapter}
        onClose={() => setCategory(null)}
      />
    );
  return <CategoryList onOpen={setCategory} onOpenTasbih={() => setTasbih(true)} />;
}

// ────────────────────────────────────────────── التصنيفات

function CategoryList({
  onOpen,
  onOpenTasbih,
}: {
  onOpen: (c: DhikrCategory) => void;
  onOpenTasbih: () => void;
}) {
  const { theme, settings } = useApp();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const { categories, source } = getAdhkar();

  const digits = (v: number | string) => localizeDigits(String(v), settings.useArabicNumerals);

  const todayCount =
    settings.tasbih.date === `${new Date().getFullYear()}-${new Date().getMonth() + 1}-${new Date().getDate()}`
      ? settings.tasbih.total
      : 0;

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.lg, paddingBottom: bottomInset(layout, insets.bottom) },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <AppText
        variant="title"
        color={theme.text}
        style={styles.pageTitle}
        accessibilityRole="header"
      >
        الأذكار
      </AppText>

      <Pressable
        onPress={onOpenTasbih}
        accessibilityRole="button"
        accessibilityLabel={
          todayCount > 0 ? `المسبحة، سبّحت اليوم ${todayCount} مرة` : 'المسبحة'
        }
        style={({ pressed }) => [
          styles.card,
          styles.tasbihCard,
          { backgroundColor: theme.accentSoft, borderColor: theme.accent, flexDirection: rtlRow },
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.cardText}>
          <AppText variant="subtitle" color={theme.accent}>
            المسبحة
          </AppText>
          <AppText variant="caption" color={theme.textMuted}>
            {todayCount > 0 ? `سبّحت اليوم ${digits(todayCount)} مرة` : 'عدّاد التسبيح والاستغفار'}
          </AppText>
        </View>
        <AppText variant="subtitle" color={theme.accent}>
          ‹
        </AppText>
      </Pressable>

      {categories.map((cat) => {
        const total = cat.chapters.reduce((n, ch) => n + ch.entries.length, 0);
        return (
          <Pressable
            key={cat.key}
            onPress={() => onOpen(cat)}
            accessibilityRole="button"
            accessibilityLabel={`${cat.name}، ${cat.chapters.length} باباً، ${total} ذكراً`}
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border, flexDirection: rtlRow },
              theme.shadow,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.cardText}>
              <AppText variant="subtitle" color={theme.text}>
                {cat.name}
              </AppText>
              <AppText variant="caption" color={theme.textMuted}>
                {digits(cat.chapters.length)} باباً · {digits(total)} ذكراً
              </AppText>
            </View>
            <AppText variant="subtitle" color={theme.accent}>
              ‹
            </AppText>
          </Pressable>
        );
      })}

      <AppText variant="caption" color={theme.textFaint} style={styles.source}>
        المصدر: {source}
      </AppText>
    </ScrollView>
  );
}

// ────────────────────────────────────────────── أبواب التصنيف

function ChapterList({
  category,
  onOpen,
  onClose,
}: {
  category: DhikrCategory;
  onOpen: (c: DhikrChapter) => void;
  onClose: () => void;
}) {
  const { theme, settings } = useApp();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const digits = (v: number | string) => localizeDigits(String(v), settings.useArabicNumerals);

  return (
    <View style={styles.flex}>
      <Header title={category.name} onClose={onClose} insetTop={insets.top} />

      <FlatList
        data={category.chapters}
        keyExtractor={(c) => String(c.id)}
        contentContainerStyle={[styles.content, { paddingBottom: bottomInset(layout, insets.bottom) }]}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => onOpen(item)}
            accessibilityRole="button"
            accessibilityLabel={`${item.title}، ${item.entries.length} ذكراً`}
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border, flexDirection: rtlRow },
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.cardText}>
              <AppText variant="subtitle" color={theme.text}>
                {item.title}
              </AppText>
              <AppText variant="caption" color={theme.textMuted}>
                {digits(item.entries.length)} ذكراً
              </AppText>
            </View>
            <AppText variant="subtitle" color={theme.accent}>
              ‹
            </AppText>
          </Pressable>
        )}
      />
    </View>
  );
}

// ────────────────────────────────────────────── أذكار الباب مع العدّاد

function DhikrList({ chapter, onClose }: { chapter: DhikrChapter; onClose: () => void }) {
  const { theme, settings } = useApp();
  const insets = useSafeAreaInsets();
  const layout = useLayout();

  // العدّاد يبدأ من عدد التكرار المطلوب وينقص بكل ضغطة
  const [remaining, setRemaining] = useState<Record<number, number>>(() =>
    Object.fromEntries(chapter.entries.map((e) => [e.id, e.repeat])),
  );

  const digits = (v: number | string) => localizeDigits(String(v), settings.useArabicNumerals);

  const done = useMemo(
    () => chapter.entries.filter((e) => (remaining[e.id] ?? e.repeat) === 0).length,
    [remaining, chapter.entries],
  );

  const tap = (id: number) => {
    setRemaining((current) => {
      const left = current[id] ?? 0;
      if (left <= 0) return current;
      const next = left - 1;
      void Haptics.impactAsync(
        next === 0 ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light,
      );
      return { ...current, [id]: next };
    });
  };

  const reset = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRemaining(Object.fromEntries(chapter.entries.map((e) => [e.id, e.repeat])));
  };

  const progress = chapter.entries.length > 0 ? done / chapter.entries.length : 0;

  return (
    <View style={styles.flex}>
      <Header
        title={chapter.title}
        onClose={onClose}
        insetTop={insets.top}
        action={{ label: 'إعادة', onPress: reset }}
      />

      <View style={[styles.progressTrack, { backgroundColor: theme.border, flexDirection: rtlRow }]}>
        <View
          style={[
            styles.progressBar,
            { backgroundColor: theme.accent, width: `${Math.round(progress * 100)}%` },
          ]}
        />
      </View>

      <FlatList
        data={chapter.entries}
        keyExtractor={(e) => String(e.id)}
        contentContainerStyle={[styles.content, { paddingBottom: bottomInset(layout, insets.bottom) }]}
        renderItem={({ item }) => {
          const left = remaining[item.id] ?? item.repeat;
          const complete = left === 0;

          return (
            <Pressable
              onPress={() => tap(item.id)}
              accessibilityRole="button"
              accessibilityLabel={
                complete
                  ? 'ذكر مكتمل، اضغط لإعادة العدّ'
                  : `اضغط بعد قراءة الذكر، بقي ${left} من ${item.repeat}`
              }
              accessibilityState={{ checked: complete }}
              style={({ pressed }) => [
                styles.dhikrCard,
                {
                  backgroundColor: complete ? theme.accentSoft : theme.surface,
                  borderColor: complete ? theme.accent : theme.border,
                },
                pressed && styles.pressed,
              ]}
            >
              <AppText
                variant="dhikr"
                color={complete ? theme.textMuted : theme.text}
                style={styles.dhikrText}
              >
                {item.text}
              </AppText>

              <View style={[styles.dhikrFooter, { flexDirection: rtlRow, borderTopColor: theme.border }]}>
                <AppText variant="caption" color={theme.textMuted}>
                  {item.repeat > 1 ? `تُقال ${digits(item.repeat)} مرات` : 'تُقال مرة واحدة'}
                </AppText>

                <View
                  style={[
                    styles.counter,
                    {
                      backgroundColor: complete ? theme.accent : 'transparent',
                      borderColor: complete ? theme.accent : theme.border,
                    },
                  ]}
                >
                  {complete ? (
                    <Icon name="check" size={16} color={theme.onAccent} />
                  ) : (
                    <AppText variant="label" color={theme.accent}>
                      {digits(left)}
                    </AppText>
                  )}
                </View>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

// ────────────────────────────────────────────── رأس مشترك

function Header({
  title,
  onClose,
  insetTop,
  action,
}: {
  title: string;
  onClose: () => void;
  insetTop: number;
  action?: { label: string; onPress: () => void };
}) {
  const { theme } = useApp();

  return (
    <View
      style={[
        styles.header,
        { paddingTop: insetTop + spacing.md, flexDirection: rtlRow, borderBottomColor: theme.border },
      ]}
    >
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="رجوع"
        style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
      >
        <Icon name="chevronStart" size={20} color={theme.accent} />
        <AppText variant="label" color={theme.accent}>
          رجوع
        </AppText>
      </Pressable>

      <AppText
        variant="subtitle"
        color={theme.text}
        numberOfLines={1}
        style={styles.headerTitle}
        accessibilityRole="header"
      >
        {title}
      </AppText>

      {action ? (
        <Pressable
          onPress={action.onPress}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
        >
          <AppText variant="caption" color={theme.textMuted}>
            {action.label}
          </AppText>
        </Pressable>
      ) : (
        <View style={styles.headerSpacer} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    ...centeredContent,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  pageTitle: {
    marginBottom: spacing.lg,
  },
  card: {
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  cardText: {
    flex: 1,
  },
  tasbihCard: {
    marginBottom: spacing.lg,
  },
  source: {
    textAlign: 'center',
    marginTop: spacing.lg,
  },
  pressed: {
    opacity: 0.6,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 44,
    paddingHorizontal: spacing.xs,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 48,
  },
  progressTrack: {
    height: 3,
  },
  progressBar: {
    height: '100%',
  },
  dhikrCard: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: spacing.md,
  },
  dhikrText: {
    marginBottom: spacing.md,
  },
  dhikrFooter: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  counter: {
    minWidth: 40,
    height: 32,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
});
