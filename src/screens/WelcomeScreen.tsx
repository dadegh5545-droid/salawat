/**
 * أول ما يراه من لم يضبط موقعه بعد.
 *
 * الشاشة كانت بطاقة صغيرة في زاوية شاشة المواقيت، فتظهر الواجهة شبه
 * فارغة بلا سبب مفهوم. هنا نشرح لماذا نحتاج المدينة، ونعطي طريقين:
 * تحديد تلقائي، أو بحث بالاسم.
 */

import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '../state/AppContext';
import { radius, spacing } from '../theme';
import { bottomInset, useLayout } from '../lib/responsive';
import { AppText, rtlRow } from '../components/AppText';
import { Button } from '../components/Controls';
import { CitySearch } from '../components/CitySearch';
import { Icon } from '../components/Icon';

export function WelcomeScreen() {
  const { theme, locationStatus, locationError, refreshLocation, setCityLocation } = useApp();
  const insets = useSafeAreaInsets();
  const layout = useLayout();

  const busy = locationStatus === 'loading';

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + spacing.xxl,
          paddingBottom: bottomInset(layout, insets.bottom),
        },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[styles.column, { maxWidth: layout.contentWidth }]}>
        {/* ── الهوية */}
        <View style={styles.brand}>
          <View
            style={[
              styles.mark,
              { backgroundColor: theme.accentSoft, borderColor: theme.border },
            ]}
          >
            <Icon name="mosque" size={34} color={theme.accent} />
          </View>

          <AppText variant="display" color={theme.text} style={styles.wordmark} heading={1}>
            صلاتي
          </AppText>
          <AppText variant="body" color={theme.textMuted} style={styles.tagline}>
            مواقيت الصلاة، والمصحف كاملاً، وأذكار حصن المسلم، وأدعية قرآنية.
          </AppText>
        </View>

        {/* ── لماذا نحتاج المدينة */}
        <View
          style={[
            styles.why,
            { backgroundColor: theme.surface, borderColor: theme.border },
            theme.shadow,
          ]}
        >
          <AppText variant="subtitle" color={theme.text}>
            لماذا نحتاج مدينتك؟
          </AppText>
          <AppText variant="body" color={theme.textMuted} style={styles.paragraph}>
            مواقيت الصلاة تختلف باختلاف المكان، فهي محسوبة من موضع الشمس عند
            خطّ عرضك وطولك. تكفي المدينة لحسابها بدقّة.
          </AppText>

          <View style={[styles.privacy, { flexDirection: rtlRow, borderTopColor: theme.border }]}>
            <Icon name="info" size={17} color={theme.textFaint} />
            <AppText variant="caption" color={theme.textFaint} style={styles.privacyText}>
              الحساب يجري على جهازك بالكامل. لا يُرسل موقعك إلى أي خادم، ولا
              يحتاج التطبيق إنترنت بعد فتحه أوّل مرّة.
            </AppText>
          </View>
        </View>

        {/* ── الطريق الأول: تحديد تلقائي */}
        <View style={styles.action}>
          {busy ? (
            <View style={[styles.busy, { flexDirection: rtlRow }]}>
              <ActivityIndicator color={theme.accent} />
              <AppText variant="body" color={theme.textMuted}>
                جارٍ تحديد موقعك…
              </AppText>
            </View>
          ) : (
            <Button
              label="تحديد موقعي تلقائياً"
              icon="location"
              block
              onPress={() => void refreshLocation()}
              accessibilityHint="يطلب إذن الموقع من جهازك لتحديد مدينتك"
            />
          )}

          {locationError ? (
            <View
              style={[
                styles.error,
                { backgroundColor: theme.accentSoft, borderColor: theme.border },
              ]}
            >
              <AppText variant="caption" color={theme.text} style={styles.errorText}>
                {locationError}
              </AppText>
              <AppText variant="caption" color={theme.textFaint} style={styles.errorText}>
                يمكنك تجاوز ذلك باختيار مدينتك من القائمة أدناه.
              </AppText>
            </View>
          ) : null}
        </View>

        {/* ── الطريق الثاني: البحث بالاسم */}
        <View style={styles.searchBlock}>
          <View style={[styles.divider, { flexDirection: rtlRow }]}>
            <View style={[styles.line, { backgroundColor: theme.border }]} />
            <AppText variant="caption" color={theme.textFaint}>
              أو اختر مدينتك
            </AppText>
            <View style={[styles.line, { backgroundColor: theme.border }]} />
          </View>

          <CitySearch onSelect={(city) => void setCityLocation(city)} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  column: {
    width: '100%',
    gap: spacing.xl,
  },
  brand: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  mark: {
    width: 72,
    height: 72,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  wordmark: {
    textAlign: 'center',
  },
  tagline: {
    textAlign: 'center',
    maxWidth: 340,
  },
  why: {
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  paragraph: {
    marginTop: spacing.sm,
  },
  privacy: {
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  privacyText: {
    flex: 1,
    lineHeight: 21,
  },
  action: {
    gap: spacing.md,
  },
  busy: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    minHeight: 44,
  },
  error: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.xs,
  },
  errorText: {
    lineHeight: 22,
  },
  searchBlock: {
    gap: spacing.lg,
  },
  divider: {
    alignItems: 'center',
    gap: spacing.md,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
});
