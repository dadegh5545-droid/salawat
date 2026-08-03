import React, { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type ViewToken,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

import { useApp } from '../state/AppContext';
import { radius, spacing } from '../theme';
import { ayahMark, localizeDigits } from '../lib/datetime';
import {
  getQuran,
  searchQuran,
  showsBasmala,
  surahVerses,
  type Surah,
} from '../lib/content';
import { AppText, rtlRow } from '../components/AppText';

export function QuranScreen() {
  const { settings, updateSettings } = useApp();
  const [open, setOpen] = useState<{ surah: Surah; scrollTo?: number } | null>(null);

  if (open) {
    return (
      <SurahReader
        surah={open.surah}
        scrollTo={open.scrollTo}
        onClose={() => setOpen(null)}
      />
    );
  }

  return (
    <SurahIndex
      lastRead={settings.lastRead}
      onOpen={(surah, verse) => setOpen({ surah, scrollTo: verse })}
      onClearLastRead={() => updateSettings({ lastRead: null })}
    />
  );
}

// ────────────────────────────────────────────── فهرس السور والبحث

interface SurahIndexProps {
  lastRead: { surah: number; verse: number } | null;
  onOpen: (surah: Surah, verse?: number) => void;
  onClearLastRead: () => void;
}

function SurahIndex({ lastRead, onOpen, onClearLastRead }: SurahIndexProps) {
  const { theme, settings } = useApp();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');

  const { surahs } = getQuran();
  const digits = (v: number | string) => localizeDigits(String(v), settings.useArabicNumerals);

  // بحث في نصّ الآيات إن طال المدخل، وإلا ترشيح بأسماء السور
  const results = useMemo(() => {
    const q = query.trim();
    if (q.length < 2) return null;
    return searchQuran(q, 50);
  }, [query]);

  const filteredSurahs = useMemo(() => {
    const q = query.trim();
    if (!q) return surahs;
    return surahs.filter(
      (s) => s.name.includes(q) || s.latin.toLowerCase().includes(q.toLowerCase()),
    );
  }, [query, surahs]);

  const resumeSurah = lastRead ? surahs.find((s) => s.number === lastRead.surah) : undefined;

  return (
    <View style={styles.flex}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.lg }]}>
        <AppText variant="title" color={theme.text}>
          المصحف
        </AppText>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="ابحث عن سورة أو آية…"
          placeholderTextColor={theme.textFaint}
          style={[
            styles.search,
            { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text },
          ]}
        />
      </View>

      {results && results.length > 0 ? (
        <FlatList
          data={results}
          keyExtractor={(r) => `${r.surah.number}:${r.verse}`}
          contentContainerStyle={[styles.list, { paddingBottom: spacing.xxl * 4 }]}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <AppText variant="caption" color={theme.textMuted} style={styles.resultCount}>
              {digits(results.length)} نتيجة
            </AppText>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => onOpen(item.surah, item.verse)}
              style={({ pressed }) => [
                styles.resultCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
                pressed && styles.pressed,
              ]}
            >
              <AppText variant="caption" color={theme.accent}>
                {item.surah.name} · الآية {digits(item.verse)}
              </AppText>
              <AppText variant="dhikr" color={theme.text} numberOfLines={3} style={styles.resultText}>
                {item.text}
              </AppText>
            </Pressable>
          )}
        />
      ) : results && results.length === 0 && filteredSurahs.length === 0 ? (
        <View style={styles.empty}>
          <AppText variant="body" color={theme.textMuted}>
            لا نتائج لبحثك.
          </AppText>
        </View>
      ) : (
        <FlatList
          data={filteredSurahs}
          keyExtractor={(s) => String(s.number)}
          contentContainerStyle={[styles.list, { paddingBottom: spacing.xxl * 4 }]}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={14}
          ListHeaderComponent={
            resumeSurah && lastRead ? (
              <Pressable
                onPress={() => onOpen(resumeSurah, lastRead.verse)}
                onLongPress={onClearLastRead}
                style={({ pressed }) => [
                  styles.resume,
                  { backgroundColor: theme.accentSoft, borderColor: theme.accent },
                  pressed && styles.pressed,
                ]}
              >
                <AppText variant="caption" color={theme.textMuted}>
                  متابعة القراءة
                </AppText>
                <AppText variant="subtitle" color={theme.accent}>
                  {resumeSurah.name} · الآية {digits(lastRead.verse)}
                </AppText>
              </Pressable>
            ) : null
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => onOpen(item)}
              style={({ pressed }) => [
                styles.row,
                { flexDirection: rtlRow, borderBottomColor: theme.border },
                pressed && { backgroundColor: theme.accentSoft },
              ]}
            >
              <View style={[styles.rowStart, { flexDirection: rtlRow }]}>
                <View style={[styles.numberBadge, { borderColor: theme.border }]}>
                  <AppText variant="caption" color={theme.accent}>
                    {digits(item.number)}
                  </AppText>
                </View>
                <View>
                  <AppText variant="subtitle" color={theme.text}>
                    {item.name}
                  </AppText>
                  <AppText variant="caption" color={theme.textMuted}>
                    {item.place} · {digits(item.count)} آية
                  </AppText>
                </View>
              </View>
              <AppText variant="caption" color={theme.textFaint}>
                {item.latin}
              </AppText>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

// ────────────────────────────────────────────── قارئ السورة

interface SurahReaderProps {
  surah: Surah;
  scrollTo?: number;
  onClose: () => void;
}

interface Verse {
  number: number;
  text: string;
}

function SurahReader({ surah, scrollTo, onClose }: SurahReaderProps) {
  const { theme, settings, updateSettings } = useApp();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<Verse>>(null);

  /**
   * آخر آية مرئية تُتابَع في ref لا في state.
   * تحديث الإعدادات مع كل تمرير كان يعيد بناء القائمة ويوقعها في حلقة،
   * فنكتفي بالحفظ مرة واحدة عند مغادرة السورة.
   */
  const visibleVerse = useRef(scrollTo ?? 1);
  /** القفز لموضع القراءة يحدث مرة واحدة فقط */
  const jumped = useRef(false);

  const saveAndClose = () => {
    updateSettings({ lastRead: { surah: surah.number, verse: visibleVerse.current } });
    onClose();
  };

  // FlatList لا يقبل تغيّر هذين بين الرندرات، فنثبّتهما في ref
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60 }).current;
  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken<Verse>[] }) => {
      const first = viewableItems[0]?.item;
      if (first) visibleVerse.current = first.number;
    },
  ).current;

  const verses = useMemo(() => surahVerses(surah), [surah]);
  const { basmala } = getQuran();
  const digits = (v: number | string) => localizeDigits(String(v), settings.useArabicNumerals);

  const fontSize = 25 + settings.quranFontScale;
  const lineHeight = fontSize * 2.3;

  const changeScale = (delta: number) => {
    const next = Math.max(-6, Math.min(14, settings.quranFontScale + delta));
    if (next === settings.quranFontScale) return;
    void Haptics.selectionAsync();
    updateSettings({ quranFontScale: next });
  };

  return (
    <View style={styles.flex}>
      <View
        style={[
          styles.readerHeader,
          {
            paddingTop: insets.top + spacing.md,
            flexDirection: rtlRow,
            borderBottomColor: theme.border,
          },
        ]}
      >
        <Pressable
          onPress={saveAndClose}
          hitSlop={12}
          style={({ pressed }) => (pressed ? styles.pressed : null)}
        >
          <AppText variant="subtitle" color={theme.accent}>
            ‹ رجوع
          </AppText>
        </Pressable>

        <View style={styles.readerTitle}>
          <AppText variant="subtitle" color={theme.text} style={styles.center}>
            {surah.name}
          </AppText>
          <AppText variant="caption" color={theme.textMuted} style={styles.center}>
            {surah.place} · {digits(surah.count)} آية
          </AppText>
        </View>

        <View style={[styles.zoom, { flexDirection: rtlRow }]}>
          <Pressable onPress={() => changeScale(-2)} hitSlop={8}>
            <AppText variant="subtitle" color={theme.textMuted}>
              ﹣
            </AppText>
          </Pressable>
          <Pressable onPress={() => changeScale(2)} hitSlop={8}>
            <AppText variant="subtitle" color={theme.textMuted}>
              ﹢
            </AppText>
          </Pressable>
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={verses}
        keyExtractor={(v) => String(v.number)}
        contentContainerStyle={[styles.reader, { paddingBottom: spacing.xxl * 4 }]}
        initialNumToRender={12}
        // القفز لآية بعيدة قد يفشل قبل قياس العناصر، ونتجاهله بلا تعطّل
        onScrollToIndexFailed={() => {}}
        onContentSizeChange={() => {
          if (jumped.current || !scrollTo || scrollTo <= 1) return;
          jumped.current = true;
          listRef.current?.scrollToIndex({ index: scrollTo - 1, animated: false });
        }}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        ListHeaderComponent={
          showsBasmala(surah.number) ? (
            <AppText
              variant="quran"
              color={theme.accent}
              style={[styles.basmala, { fontSize: fontSize + 1, lineHeight }]}
            >
              {basmala}
            </AppText>
          ) : null
        }
        renderItem={({ item }) => (
          <View style={styles.verse}>
            <AppText variant="quran" color={theme.text} style={{ fontSize, lineHeight }}>
              {item.text}{' '}
              <AppText variant="quran" color={theme.accent} style={{ fontSize, lineHeight }}>
                {ayahMark(item.number)}
              </AppText>
            </AppText>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  search: {
    marginTop: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: 15,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  list: {
    paddingHorizontal: spacing.lg,
  },
  row: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowStart: {
    alignItems: 'center',
    gap: spacing.md,
  },
  numberBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resume: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: spacing.lg,
    alignItems: 'flex-end',
  },
  resultCount: {
    marginBottom: spacing.sm,
  },
  resultCard: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: spacing.sm,
  },
  resultText: {
    marginTop: spacing.xs,
  },
  empty: {
    padding: spacing.xxl,
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  readerHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  readerTitle: {
    flex: 1,
  },
  center: {
    textAlign: 'center',
  },
  zoom: {
    gap: spacing.lg,
    alignItems: 'center',
  },
  reader: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },
  basmala: {
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  verse: {
    marginBottom: spacing.sm,
  },
});
