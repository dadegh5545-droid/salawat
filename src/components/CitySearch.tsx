/**
 * البحث عن مدينة — الطريق الأسهل لضبط الموقع.
 *
 * القائمة مدمجة مع التطبيق، فالبحث يجري على الجهاز ولا يغادره حرف
 * ممّا يكتبه المستخدم. الإحداثيات اليدوية تبقى متاحة لمن يريدها،
 * لكنها ليست الواجهة الأولى.
 */

import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { useApp } from '../state/AppContext';
import { radius, spacing } from '../theme';
import { searchCities, SUGGESTED_CITIES, type City } from '../lib/cities';
import { AppText, rtlRow } from './AppText';
import { Icon } from './Icon';
import { TOUCH_TARGET } from './Controls';

interface CitySearchProps {
  onSelect: (city: City) => void;
  /** يُعرض تحت الحقل قبل أن يكتب المستخدم شيئاً */
  showSuggestions?: boolean;
  autoFocus?: boolean;
}

export function CitySearch({ onSelect, showSuggestions = true, autoFocus }: CitySearchProps) {
  const { theme } = useApp();
  const [query, setQuery] = useState('');

  const results = useMemo(() => searchCities(query), [query]);
  const typing = query.trim().length > 0;
  const list = typing ? results : showSuggestions ? SUGGESTED_CITIES : [];

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.field,
          { flexDirection: rtlRow, backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <Icon name="search" size={19} color={theme.textFaint} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="ابحث عن مدينتك…"
          placeholderTextColor={theme.textFaint}
          autoFocus={autoFocus}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="ابحث عن مدينتك"
          accessibilityHint="اكتب اسم المدينة ثم اخترها من النتائج"
          style={[styles.input, { color: theme.text }]}
          // اختيار أول نتيجة عند الضغط على «بحث» في لوحة المفاتيح
          onSubmitEditing={() => {
            if (results.length > 0) onSelect(results[0]);
          }}
        />
        {typing ? (
          <Pressable
            onPress={() => setQuery('')}
            accessibilityRole="button"
            accessibilityLabel="مسح البحث"
            hitSlop={10}
          >
            <Icon name="close" size={18} color={theme.textFaint} />
          </Pressable>
        ) : null}
      </View>

      {!typing && showSuggestions ? (
        <AppText variant="caption" color={theme.textFaint} style={styles.hint}>
          مدن شائعة
        </AppText>
      ) : null}

      {typing && results.length === 0 ? (
        <View style={styles.empty}>
          <AppText variant="body" color={theme.textMuted}>
            لا توجد مدينة بهذا الاسم في القائمة.
          </AppText>
          <AppText variant="caption" color={theme.textFaint} style={styles.emptyHint}>
            جرّب اسم أقرب مدينة كبيرة، أو أدخل الإحداثيات من الإعدادات المتقدّمة.
          </AppText>
        </View>
      ) : null}

      <View style={styles.list} accessibilityRole="list">
        {list.map((city) => (
          <Pressable
            key={`${city.name}-${city.country}`}
            onPress={() => onSelect(city)}
            accessibilityRole="button"
            accessibilityLabel={`${city.name}، ${city.country}`}
            style={({ pressed }) => [
              styles.item,
              { flexDirection: rtlRow, borderColor: theme.border },
              pressed && { backgroundColor: theme.accentSoft },
            ]}
          >
            <View style={[styles.itemText, { flexDirection: rtlRow }]}>
              <Icon name="location" size={17} color={theme.textFaint} />
              <AppText variant="subtitle" color={theme.text}>
                {city.name}
              </AppText>
            </View>
            <AppText variant="caption" color={theme.textMuted}>
              {city.country}
            </AppText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  field: {
    alignItems: 'center',
    gap: spacing.md,
    minHeight: TOUCH_TARGET + 4,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    fontSize: 15,
    textAlign: 'right',
    writingDirection: 'rtl',
    // الحقل نفسه يوفّر الارتفاع، فلا نضيف حشواً رأسياً يزيحه
    paddingVertical: 0,
  },
  hint: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  list: {
    gap: spacing.xs,
  },
  item: {
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: TOUCH_TARGET + 6,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
  },
  itemText: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  empty: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xs,
    gap: spacing.xs,
  },
  emptyHint: {
    lineHeight: 22,
  },
});
