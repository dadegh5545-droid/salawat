import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { bottomInset, centeredContent, useLayout } from '../lib/responsive';
import { ayahMark, localizeDigits, normalizeDigits } from '../lib/datetime';
import { bookmarkKey, hasBookmark, toggleBookmark } from '../lib/settings';
import {
  getQuran,
  searchQuran,
  showsBasmala,
  surahVerses,
  type Surah,
} from '../lib/content';
import { AppText, rtlRow } from '../components/AppText';
import { Icon } from '../components/Icon';

/** حدود تكبير خط المصحف بالنقاط، فوق الحجم الأساسي ٢٥ */
const MIN_SCALE = -6;
const MAX_SCALE = 14;

export function QuranScreen() {
  const { settings, updateSettings } = useApp();
  const [open, setOpen] = useState<{ surah: Surah; scrollTo?: number } | null>(null);
  const [view, setView] = useState<'index' | 'bookmarks'>('index');

  if (open) {
    return (
      <SurahReader
        surah={open.surah}
        scrollTo={open.scrollTo}
        onClose={() => setOpen(null)}
      />
    );
  }

  if (view === 'bookmarks') {
    return (
      <BookmarksView
        onOpen={(surah, verse) => setOpen({ surah, scrollTo: verse })}
        onBack={() => setView('index')}
      />
    );
  }

  return (
    <SurahIndex
      lastRead={settings.lastRead}
      bookmarkCount={settings.bookmarks.length}
      onOpen={(surah, verse) => setOpen({ surah, scrollTo: verse })}
      onClearLastRead={() => updateSettings({ lastRead: null })}
      onShowBookmarks={() => setView('bookmarks')}
    />
  );
}

// ────────────────────────────────────────────── فهرس السور والبحث

interface SurahIndexProps {
  lastRead: { surah: number; verse: number } | null;
  bookmarkCount: number;
  onOpen: (surah: Surah, verse?: number) => void;
  onClearLastRead: () => void;
  onShowBookmarks: () => void;
}

function SurahIndex({
  lastRead,
  bookmarkCount,
  onOpen,
  onClearLastRead,
  onShowBookmarks,
}: SurahIndexProps) {
  const { theme, settings } = useApp();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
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

    // البحث بالرقم: من كتب «١٨» أو «18» يريد سورة الكهف
    const asNumber = Number(normalizeDigits(q));
    if (Number.isInteger(asNumber) && asNumber >= 1 && asNumber <= 114) {
      const byNumber = surahs.filter((s) => s.number === asNumber);
      if (byNumber.length) return byNumber;
    }

    return surahs.filter(
      (s) => s.name.includes(q) || s.latin.toLowerCase().includes(q.toLowerCase()),
    );
  }, [query, surahs]);

  const resumeSurah = lastRead ? surahs.find((s) => s.number === lastRead.surah) : undefined;
  const listPadding = bottomInset(layout, insets.bottom);

  return (
    <View style={styles.flex}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.lg }]}>
        <View style={[styles.headerRow, { flexDirection: rtlRow }]}>
          <AppText variant="title" color={theme.text} heading={1}>
            المصحف
          </AppText>

          {bookmarkCount > 0 ? (
            <Pressable
              onPress={onShowBookmarks}
              accessibilityRole="button"
              accessibilityLabel={`العلامات المرجعية، ${bookmarkCount}`}
              style={({ pressed }) => [
                styles.bookmarksButton,
                { flexDirection: rtlRow, borderColor: theme.border },
                pressed && { backgroundColor: theme.accentSoft },
              ]}
            >
              <Icon name="bookmark" size={17} color={theme.accent} />
              <AppText variant="caption" color={theme.accent}>
                {digits(bookmarkCount)}
              </AppText>
            </Pressable>
          ) : null}
        </View>

        <View
          style={[
            styles.searchField,
            { flexDirection: rtlRow, backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Icon name="search" size={18} color={theme.textFaint} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="ابحث باسم السورة أو رقمها أو بنصّ آية…"
            placeholderTextColor={theme.textFaint}
            accessibilityLabel="البحث في المصحف"
            accessibilityHint="اكتب اسم سورة أو رقمها أو جزءاً من آية"
            style={[styles.search, { color: theme.text }]}
          />
          {query ? (
            <Pressable
              onPress={() => setQuery('')}
              accessibilityRole="button"
              accessibilityLabel="مسح البحث"
              hitSlop={10}
            >
              <Icon name="close" size={17} color={theme.textFaint} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {results && results.length > 0 ? (
        <FlatList
          data={results}
          keyExtractor={(r) => `${r.surah.number}:${r.verse}`}
          contentContainerStyle={[styles.list, { paddingBottom: listPadding }]}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <AppText variant="caption" color={theme.textMuted} style={styles.resultCount}>
              {digits(results.length)} نتيجة
            </AppText>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => onOpen(item.surah, item.verse)}
              accessibilityRole="button"
              accessibilityLabel={`${item.surah.name}، الآية ${item.verse}`}
              accessibilityHint="افتح السورة عند هذه الآية"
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
          contentContainerStyle={[styles.list, { paddingBottom: listPadding }]}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={14}
          ListHeaderComponent={
            resumeSurah && lastRead ? (
              <Pressable
                onPress={() => onOpen(resumeSurah, lastRead.verse)}
                onLongPress={onClearLastRead}
                accessibilityRole="button"
                accessibilityLabel={
                  `متابعة القراءة: ${resumeSurah.name}، الآية ${lastRead.verse}`
                }
                accessibilityHint="اضغط للمتابعة، أو اضغط مطوّلاً لمسح الموضع المحفوظ"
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
              // زرّ حقيقي في المتصفّح: يصله Tab ويستجيب لـEnter وSpace
              accessibilityRole="button"
              accessibilityLabel={
                `سورة ${item.name}، رقم ${item.number}، ${item.count} آية، ${item.place}`
              }
              accessibilityHint="افتح السورة للقراءة"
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

/** ثابت خارج المكوّن — FlatList يرفض تغيّره بين الرندرات */
const VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 60 };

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

  // FlatList لا يقبل تغيّر المُعالِج بين الرندرات — useCallback بلا تبعيات
  // يعطي مرجعاً ثابتاً، والـ ref المُشار إليه ثابت أصلاً
  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken<Verse>[] }) => {
      const first = viewableItems[0]?.item;
      if (first) visibleVerse.current = first.number;
    },
    [],
  );

  const verses = useMemo(() => surahVerses(surah), [surah]);
  const { basmala } = getQuran();
  const digits = (v: number | string) => localizeDigits(String(v), settings.useArabicNumerals);

  const fontSize = 25 + settings.quranFontScale;
  const lineHeight = fontSize * 2.3;

  const changeScale = (delta: number) => {
    const next = Math.max(MIN_SCALE, Math.min(MAX_SCALE, settings.quranFontScale + delta));
    if (next === settings.quranFontScale) return;
    void Haptics.selectionAsync();
    updateSettings({ quranFontScale: next });
  };

  const toggleVerseBookmark = useCallback(
    (verse: number) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      updateSettings({
        bookmarks: toggleBookmark(settings.bookmarks, surah.number, verse, Date.now()),
      });
    },
    [settings.bookmarks, surah.number, updateSettings],
  );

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
          accessibilityRole="button"
          accessibilityLabel="رجوع إلى فهرس السور"
          style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
        >
          <Icon name="chevronStart" size={20} color={theme.accent} />
          <AppText variant="label" color={theme.accent}>
            رجوع
          </AppText>
        </Pressable>

        <View style={styles.readerTitle}>
          <AppText variant="subtitle" color={theme.text} style={styles.center} heading={2}>
            {surah.name}
          </AppText>
          <AppText variant="caption" color={theme.textMuted} style={styles.center}>
            {surah.place} · {digits(surah.count)} آية
          </AppText>
        </View>

        <View style={[styles.zoom, { flexDirection: rtlRow }]}>
          <Pressable
            onPress={() => changeScale(-2)}
            disabled={settings.quranFontScale <= MIN_SCALE}
            accessibilityRole="button"
            accessibilityLabel="تصغير خط المصحف"
            accessibilityState={{ disabled: settings.quranFontScale <= MIN_SCALE }}
            style={({ pressed }) => [
              styles.zoomButton,
              { borderColor: theme.border },
              settings.quranFontScale <= MIN_SCALE && styles.disabled,
              pressed && styles.pressed,
            ]}
          >
            <Icon name="minus" size={17} color={theme.textMuted} />
          </Pressable>
          <Pressable
            onPress={() => changeScale(2)}
            disabled={settings.quranFontScale >= MAX_SCALE}
            accessibilityRole="button"
            accessibilityLabel="تكبير خط المصحف"
            accessibilityState={{ disabled: settings.quranFontScale >= MAX_SCALE }}
            style={({ pressed }) => [
              styles.zoomButton,
              { borderColor: theme.border },
              settings.quranFontScale >= MAX_SCALE && styles.disabled,
              pressed && styles.pressed,
            ]}
          >
            <Icon name="plus" size={17} color={theme.textMuted} />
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
        viewabilityConfig={VIEWABILITY_CONFIG}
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
        renderItem={({ item }) => {
          const marked = hasBookmark(settings.bookmarks, surah.number, item.number);

          return (
            <View
              style={[
                styles.verse,
                marked && { backgroundColor: theme.accentSoft, borderColor: theme.accent },
              ]}
            >
              <AppText variant="quran" color={theme.text} style={{ fontSize, lineHeight }}>
                {item.text}{' '}
                <AppText variant="quran" color={theme.accent} style={{ fontSize, lineHeight }}>
                  {ayahMark(item.number)}
                </AppText>
              </AppText>

              <Pressable
                onPress={() => toggleVerseBookmark(item.number)}
                accessibilityRole="button"
                accessibilityLabel={
                  marked
                    ? `إزالة العلامة عن الآية ${item.number}`
                    : `وضع علامة على الآية ${item.number}`
                }
                accessibilityState={{ selected: marked }}
                style={({ pressed }) => [styles.verseAction, pressed && styles.pressed]}
              >
                <Icon
                  name={marked ? 'bookmarkFilled' : 'bookmark'}
                  size={17}
                  color={marked ? theme.accent : theme.textFaint}
                />
              </Pressable>
            </View>
          );
        }}
      />
    </View>
  );
}

// ────────────────────────────────────────────── العلامات المرجعية

interface BookmarksViewProps {
  onOpen: (surah: Surah, verse: number) => void;
  onBack: () => void;
}

/** وجهة التركيز بعد حذف آخر علامة في القائمة */
const BACK_TARGET = 'back';

export function BookmarksView({ onOpen, onBack }: BookmarksViewProps) {
  const { theme, settings, updateSettings } = useApp();
  const insets = useSafeAreaInsets();
  const layout = useLayout();

  const { surahs } = getQuran();
  const digits = (v: number | string) => localizeDigits(String(v), settings.useArabicNumerals);

  /** نصّ كل آية مُعلَّمة يُقرأ من المصحف وقت العرض، فلا نخزّن نسخة منه */
  const items = useMemo(
    () =>
      settings.bookmarks
        .map((bookmark) => {
          const surah = surahs.find((s) => s.number === bookmark.surah);
          if (!surah) return null;

          const verses = surahVerses(surah);
          const verse = verses.find((v) => v.number === bookmark.verse);
          if (!verse) return null;

          return { bookmark, surah, text: verse.text };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null),
    [settings.bookmarks, surahs],
  );

  /**
   * التركيز بعد الحذف.
   *
   * الزرّ المحذوف يختفي ومعه التركيز، فيسقط إلى أوّل الصفحة ويضيع مكان
   * مستخدم لوحة المفاتيح. نحفظ وجهةً قبل الحذف وننقل التركيز إليها بعد
   * إعادة الرسم: العلامة التالية، أو السابقة إن كانت الأخيرة، أو زرّ
   * الرجوع إن فرغت القائمة.
   */
  const focusTarget = useRef<string | null>(null);
  const openRefs = useRef(new Map<string, unknown>());
  const backRef = useRef<unknown>(null);

  useEffect(() => {
    const target = focusTarget.current;
    if (!target) return;
    focusTarget.current = null;

    const node = (target === BACK_TARGET ? backRef.current : openRefs.current.get(target)) as
      | { focus?: () => void }
      | null
      | undefined;
    node?.focus?.();
  }, [items]);

  const remove = useCallback(
    (surah: number, verse: number) => {
      const key = bookmarkKey(surah, verse);
      const index = items.findIndex(
        (item) => bookmarkKey(item.bookmark.surah, item.bookmark.verse) === key,
      );
      const next = items[index + 1] ?? items[index - 1];

      focusTarget.current = next
        ? bookmarkKey(next.bookmark.surah, next.bookmark.verse)
        : BACK_TARGET;
      openRefs.current.delete(key);

      void Haptics.selectionAsync();
      updateSettings({
        bookmarks: toggleBookmark(settings.bookmarks, surah, verse, Date.now()),
      });
    },
    [items, settings.bookmarks, updateSettings],
  );

  return (
    <View style={styles.flex}>
      <View
        style={[
          styles.readerHeader,
          { paddingTop: insets.top + spacing.md, flexDirection: rtlRow, borderBottomColor: theme.border },
        ]}
      >
        <Pressable
          ref={(node) => {
            backRef.current = node;
          }}
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="رجوع إلى فهرس السور"
          style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
        >
          <Icon name="chevronStart" size={20} color={theme.accent} />
          <AppText variant="label" color={theme.accent}>
            رجوع
          </AppText>
        </Pressable>

        <View style={styles.readerTitle}>
          <AppText variant="subtitle" color={theme.text} style={styles.center} heading={2}>
            العلامات المرجعية
          </AppText>
        </View>

        {/* موازِن يبقي العنوان في الوسط */}
        <View style={styles.headerSpacer} />
      </View>

      {items.length === 0 ? (
        <View style={styles.empty}>
          <Icon name="bookmark" size={30} color={theme.textFaint} />
          <AppText variant="body" color={theme.textMuted} style={styles.center}>
            لا توجد علامات بعد.
          </AppText>
          <AppText variant="caption" color={theme.textFaint} style={styles.center}>
            اضغط أيقونة العلامة بجوار أي آية أثناء القراءة لحفظها هنا.
          </AppText>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => bookmarkKey(item.bookmark.surah, item.bookmark.verse)}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: bottomInset(layout, insets.bottom) },
          ]}
          renderItem={({ item }) => (
            /*
             * البطاقة حاوية لا زرّ: <article> بلا تفاعل، وداخلها زرّان
             * أخوان. زرٌّ داخل زرّ ترميز غير صالح — react-native-web يصيّر
             * كليهما <button> — يتخبّط فيه التنقّل بلوحة المفاتيح وقارئ
             * الشاشة، ولا يعرف المستخدم أيّهما ضغط.
             */
            <View
              role="article"
              style={[
                styles.bookmarkCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <View style={[styles.bookmarkRow, { flexDirection: rtlRow }]}>
                {/* الزرّ الرئيسي: اسم السورة ونصّ الآية معاً يفتحان الموضع */}
                <Pressable
                  ref={(node) => {
                    openRefs.current.set(
                      bookmarkKey(item.bookmark.surah, item.bookmark.verse),
                      node,
                    );
                  }}
                  onPress={() => onOpen(item.surah, item.bookmark.verse)}
                  accessibilityRole="button"
                  accessibilityLabel={`فتح ${item.surah.name} عند الآية ${item.bookmark.verse}`}
                  style={({ pressed }) => [styles.bookmarkOpen, pressed && styles.pressed]}
                >
                  <AppText variant="caption" color={theme.accent}>
                    {item.surah.name} · الآية {digits(item.bookmark.verse)}
                  </AppText>
                  <AppText
                    variant="dhikr"
                    color={theme.text}
                    numberOfLines={3}
                    style={styles.resultText}
                  >
                    {item.text}
                  </AppText>
                </Pressable>

                <Pressable
                  onPress={(event) => {
                    // الزرّان أخوان فلا تصعد النقرة إلى زرّ الفتح أصلاً،
                    // ونوقفها صراحةً لئلّا يفتح تغييرُ تخطيطٍ لاحقٍ ثغرةً
                    event?.stopPropagation?.();
                    remove(item.bookmark.surah, item.bookmark.verse);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`إزالة علامة ${item.surah.name} الآية ${item.bookmark.verse}`}
                  hitSlop={10}
                  style={({ pressed }) => [styles.bookmarkRemove, pressed && styles.pressed]}
                >
                  <Icon name="close" size={17} color={theme.textFaint} />
                </Pressable>
              </View>
            </View>
          )}
        />
      )}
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
  headerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 44,
    paddingHorizontal: spacing.xs,
  },
  headerSpacer: {
    width: 76,
  },
  bookmarksButton: {
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  searchField: {
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.md,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  zoomButton: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.35,
  },
  verseAction: {
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
    padding: spacing.sm,
  },
  bookmarkCard: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: spacing.sm,
  },
  bookmarkRow: {
    // محاذاة علوية: أيقونة الإزالة تقابل سطر اسم السورة لا وسط البطاقة
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  bookmarkOpen: {
    flex: 1,
  },
  bookmarkRemove: {
    // نصف الفرق بين ارتفاع سطر الاسم (٢١) وحجم الأيقونة (١٧)
    marginTop: 2,
  },
  search: {
    flex: 1,
    fontSize: 15,
    textAlign: 'right',
    writingDirection: 'rtl',
    paddingVertical: 0,
  },
  list: {
    ...centeredContent,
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
    gap: spacing.sm,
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
    ...centeredContent,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },
  basmala: {
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  verse: {
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
  },
});
