import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '../state/AppContext';
import { radius, spacing } from '../theme';
import { bottomInset, useLayout } from '../lib/responsive';
import { describeAlertSupport } from '../lib/capabilities';
import {
  MADHAB_META,
  METHOD_META,
  PRAYER_KEYS,
  PRAYER_META,
  WIRD_IDS,
  WIRD_META,
  type MadhabKey,
  type MethodKey,
  type ThemePreference,
} from '../lib/settings';
import { describeLocation, isValidCoordinate } from '../lib/location';
import { formatTime, localizeDigits } from '../lib/datetime';
import { sendTestNotification } from '../lib/notifications';
import { AppText, rtlRow } from '../components/AppText';
import { CitySearch } from '../components/CitySearch';
import { Icon } from '../components/Icon';
import {
  Button,
  Collapsible,
  OptionPicker,
  Segmented,
  SettingRow,
  Stepper,
  Toggle,
} from '../components/Controls';

export function SettingsScreen() {
  const {
    theme,
    settings,
    updateSettings,
    location,
    locationStatus,
    locationError,
    refreshLocation,
    setManualLocation,
    setCityLocation,
    notificationPermission,
    askNotificationPermission,
    scheduleInfo,
    capabilities,
  } = useApp();

  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const [manualOpen, setManualOpen] = useState(false);

  const support = describeAlertSupport(capabilities);

  const digits = (value: string | number) =>
    localizeDigits(String(value), settings.useArabicNumerals);

  const methodOptions = (Object.keys(METHOD_META) as MethodKey[]).map((key) => ({
    value: key,
    label: METHOD_META[key].name,
    hint: METHOD_META[key].hint,
  }));

  const madhabOptions = (Object.keys(MADHAB_META) as MadhabKey[]).map((key) => ({
    value: key,
    label: MADHAB_META[key].name,
    hint: MADHAB_META[key].hint,
  }));

  const setAdjustment = (key: (typeof PRAYER_KEYS)[number], minutes: number) => {
    updateSettings({ adjustments: { ...settings.adjustments, [key]: minutes } });
  };

  const setNotification = (key: (typeof PRAYER_KEYS)[number], on: boolean) => {
    updateSettings({ notifications: { ...settings.notifications, [key]: on } });
  };

  const handleTestNotification = async () => {
    if (notificationPermission !== 'granted') {
      await askNotificationPermission();
      return;
    }
    await sendTestNotification();
    Alert.alert('تمّ', 'سيصلك إشعار تجريبي خلال ثانيتين.');
  };

  const resetAdjustments = () => {
    updateSettings({
      adjustments: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
    });
  };

  const hasAdjustments = Object.values(settings.adjustments).some((v) => v !== 0);

  /**
   * مسح البيانات يمحو عمل المستخدم (علاماته وموضع قراءته)، فيُسأل أوّلاً.
   * الموقع يُستثنى من المسح لأن حذفه يُرجع التطبيق إلى شاشة الترحيب بلا داعٍ.
   */
  const confirmReset = () => {
    const wipe = () =>
      updateSettings({
        bookmarks: [],
        lastRead: null,
        adjustments: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
        hijriOffset: 0,
        quranFontScale: 0,
        tasbih: { date: '', count: 0, total: 0 },
      });

    if (Platform.OS === 'web') {
      // Alert.alert على الويب لا يعرض أزراراً، فنستعمل تأكيد المتصفّح
      if (typeof window !== 'undefined' && window.confirm('سيُحذف ما حفظته من علامات وموضع قراءة وتعديلات. هل تريد المتابعة؟')) {
        wipe();
      }
      return;
    }

    Alert.alert(
      'مسح البيانات المحفوظة',
      'سيُحذف ما حفظته من علامات مرجعية وموضع قراءة وتعديلات المواقيت. موقعك يبقى كما هو.',
      [
        { text: 'إلغاء', style: 'cancel' },
        { text: 'مسح', style: 'destructive', onPress: wipe },
      ],
    );
  };

  return (
    <>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + spacing.lg,
            paddingBottom: bottomInset(layout, insets.bottom),
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.column, { maxWidth: layout.contentWidth }]}>
        <AppText
          variant="title"
          color={theme.text}
          style={styles.pageTitle}
          heading={1}
        >
          الإعدادات
        </AppText>

        {/* ───────────────────────────────── الموقع */}
        <Collapsible
          title="الموقع"
          hint={location ? describeLocation(location, settings.useArabicNumerals) : 'غير محدّد'}
          defaultOpen
        >
          <View style={styles.groupPad}>
            {location ? (
              <View style={[styles.current, { borderColor: theme.border }]}>
                <View style={[styles.currentHead, { flexDirection: rtlRow }]}>
                  <Icon name="location" size={17} color={theme.accent} />
                  <AppText variant="subtitle" color={theme.text}>
                    {describeLocation(location, settings.useArabicNumerals)}
                  </AppText>
                </View>
                <AppText variant="caption" color={theme.textFaint}>
                  {digits(location.latitude.toFixed(4))}، {digits(location.longitude.toFixed(4))}
                  {location.manual ? ' · اختيار يدوي' : ' · من تحديد الموقع'}
                </AppText>
              </View>
            ) : null}

            {locationError ? (
              <AppText variant="caption" color={theme.danger} style={styles.paragraph}>
                {locationError}
              </AppText>
            ) : null}

            {locationStatus === 'loading' ? (
              <ActivityIndicator color={theme.accent} style={styles.paragraph} />
            ) : (
              <Button
                label="تحديد موقعي تلقائياً"
                icon="location"
                variant="ghost"
                block
                onPress={() => void refreshLocation()}
              />
            )}

            <AppText variant="label" color={theme.textMuted} style={styles.blockLabel}>
              أو ابحث عن مدينتك
            </AppText>
            <CitySearch onSelect={setCityLocation} showSuggestions={false} />
          </View>

          {/* الإحداثيات الخام لمن يحتاجها فقط */}
          <Collapsible title="إعدادات متقدّمة" hint="إدخال الإحداثيات يدوياً">
            <View style={styles.groupPad}>
              <AppText variant="caption" color={theme.textMuted}>
                استخدم هذا إن لم تجد مدينتك في القائمة. تجد إحداثيات أي مكان بالبحث عنه في الخرائط.
              </AppText>
              <Button
                label="إدخال إحداثيات"
                variant="ghost"
                block
                onPress={() => setManualOpen(true)}
              />
            </View>
          </Collapsible>
        </Collapsible>

        {/* ───────────────────────────────── حساب المواقيت */}
        <Collapsible
          title="حساب المواقيت"
          hint={`${METHOD_META[settings.method].name} · ${MADHAB_META[settings.madhab].name}`}
          defaultOpen
        >
          <OptionPicker
            title="طريقة الحساب"
            value={settings.method}
            options={methodOptions}
            onChange={(method) => updateSettings({ method })}
          >
            {(open, current) => (
              <SettingRow label="الهيئة" hint={current?.hint} onPress={open}>
                <AppText variant="label" color={theme.accent}>
                  {current?.label} ‹
                </AppText>
              </SettingRow>
            )}
          </OptionPicker>

          <OptionPicker
            title="مذهب العصر"
            value={settings.madhab}
            options={madhabOptions}
            onChange={(madhab) => updateSettings({ madhab })}
          >
            {(open, current) => (
              <SettingRow label="وقت العصر" hint={current?.hint} onPress={open} last>
                <AppText variant="label" color={theme.accent}>
                  {current?.label} ‹
                </AppText>
              </SettingRow>
            )}
          </OptionPicker>

          <Collapsible
            title="تعديل المواقيت"
            hint={hasAdjustments ? 'فيه تعديلات مفعّلة' : 'بالدقائق، لمطابقة مسجدك'}
          >
            {PRAYER_KEYS.map((key, index) => (
              <SettingRow
                key={key}
                label={PRAYER_META[key].name}
                last={index === PRAYER_KEYS.length - 1 && !hasAdjustments}
              >
                <Stepper
                  value={settings.adjustments[key]}
                  min={-30}
                  max={30}
                  subject={`تعديل ${PRAYER_META[key].name}`}
                  format={(v) => (v === 0 ? '—' : `${v > 0 ? '+' : '−'}${digits(Math.abs(v))}`)}
                  onChange={(minutes) => setAdjustment(key, minutes)}
                />
              </SettingRow>
            ))}

            {hasAdjustments ? (
              <View style={styles.inlineAction}>
                <Button label="إلغاء كل التعديلات" variant="ghost" onPress={resetAdjustments} />
              </View>
            ) : null}
          </Collapsible>
        </Collapsible>

        {/* ───────────────────────────────── الإشعارات */}
        <Collapsible title="الإشعارات" hint={support.title} defaultOpen>
          {/* ما تدعمه المنصّة فعلاً، قبل أي مفتاح يوهم بغير ذلك */}
          <View style={[styles.support, { borderBottomColor: theme.border }]}>
            <View style={[styles.currentHead, { flexDirection: rtlRow }]}>
              <Icon
                name={capabilities.alerts === 'full' ? 'bell' : 'bellOff'}
                size={18}
                color={capabilities.alerts === 'full' ? theme.accent : theme.textMuted}
              />
              <AppText
                variant="label"
                color={capabilities.alerts === 'full' ? theme.accent : theme.textMuted}
              >
                {support.title}
              </AppText>
            </View>
            <AppText variant="caption" color={theme.textMuted} style={styles.supportBody}>
              {support.body}
            </AppText>
          </View>

          {capabilities.alerts === 'full' ? (
            <>
              {PRAYER_KEYS.map((key) => (
                <SettingRow key={key} label={PRAYER_META[key].name} hint={PRAYER_META[key].note}>
                  <Toggle
                    label={`إشعار ${PRAYER_META[key].name}`}
                    value={settings.notifications[key]}
                    onChange={(on) => setNotification(key, on)}
                  />
                </SettingRow>
              ))}

              <SettingRow
                label="تنبيه قبل الأذان"
                hint={
                  settings.reminderMinutes === 0
                    ? 'معطّل'
                    : `يصلك تنبيه قبل الوقت بـ${digits(settings.reminderMinutes)} دقيقة`
                }
              >
                <Stepper
                  value={settings.reminderMinutes}
                  min={0}
                  max={45}
                  step={5}
                  subject="التنبيه المسبق"
                  format={(v) => (v === 0 ? 'لا' : `${digits(v)} د`)}
                  onChange={(reminderMinutes) => updateSettings({ reminderMinutes })}
                />
              </SettingRow>

              <Collapsible title="حالة الجدولة" hint="ما جُدول فعلاً على جهازك">
                <View style={styles.groupPad}>
                  <View style={[styles.statusRow, { flexDirection: rtlRow }]}>
                    <AppText variant="body" color={theme.textMuted}>
                      إذن الإشعارات
                    </AppText>
                    <AppText
                      variant="label"
                      color={notificationPermission === 'granted' ? theme.accent : theme.danger}
                    >
                      {notificationPermission === 'granted'
                        ? 'مسموح'
                        : notificationPermission === 'denied'
                          ? 'مرفوض'
                          : 'لم يُطلب'}
                    </AppText>
                  </View>

                  <View style={[styles.statusRow, { flexDirection: rtlRow }]}>
                    <AppText variant="body" color={theme.textMuted}>
                      تنبيهات مجدولة
                    </AppText>
                    <AppText variant="label" color={theme.text}>
                      {digits(scheduleInfo?.scheduled ?? 0)}
                    </AppText>
                  </View>

                  {scheduleInfo?.coversUntil ? (
                    <View style={[styles.statusRow, { flexDirection: rtlRow }]}>
                      <AppText variant="body" color={theme.textMuted}>
                        يغطّي حتى
                      </AppText>
                      <AppText variant="label" color={theme.text}>
                        {formatTime(scheduleInfo.coversUntil, {
                          use24h: settings.use24h,
                          useArabicNumerals: settings.useArabicNumerals,
                        })}{' '}
                        · {digits(scheduleInfo.coversUntil.getDate())}/
                        {digits(scheduleInfo.coversUntil.getMonth() + 1)}
                      </AppText>
                    </View>
                  ) : null}

                  <AppText variant="caption" color={theme.textFaint} style={styles.paragraph}>
                    تُجدّد التنبيهات تلقائياً كلّما فتحت التطبيق، فافتحه مرّة كل أسبوع على الأقل.
                    {scheduleInfo?.truncated
                      ? ' بلغنا الحدّ الأقصى الذي يسمح به النظام، فأُبقيت التنبيهات الأقرب.'
                      : ''}
                  </AppText>

                  <Button
                    label={
                      notificationPermission === 'granted' ? 'تجربة الإشعار' : 'السماح بالإشعارات'
                    }
                    variant="ghost"
                    block
                    onPress={() => void handleTestNotification()}
                  />
                </View>
              </Collapsible>
            </>
          ) : null}
        </Collapsible>

        {/* ───────────────────────────────── الأوراد اليومية */}
        <Collapsible title="الأوراد اليومية" hint="تذكير بالأذكار والورد">
          {WIRD_IDS.map((id, index) => {
            const wird = settings.wird[id];
            const meta = WIRD_META[id];
            const anchorName = PRAYER_META[wird.anchor].name;
            const sign = wird.offsetMinutes >= 0 ? 'بعد' : 'قبل';

            return (
              <React.Fragment key={id}>
                <SettingRow
                  label={meta.name}
                  hint={
                    wird.enabled
                      ? `${sign} ${anchorName} بـ${digits(Math.abs(wird.offsetMinutes))} دقيقة`
                      : meta.hint
                  }
                >
                  <Toggle
                    label={meta.name}
                    value={wird.enabled}
                    onChange={(enabled) =>
                      updateSettings({ wird: { ...settings.wird, [id]: { ...wird, enabled } } })
                    }
                  />
                </SettingRow>

                {wird.enabled ? (
                  <>
                    <OptionPicker
                      title={`وقت ${meta.name}`}
                      value={wird.anchor}
                      options={PRAYER_KEYS.map((k) => ({
                        value: k,
                        label: PRAYER_META[k].name,
                        hint: PRAYER_META[k].note,
                      }))}
                      onChange={(anchor) =>
                        updateSettings({ wird: { ...settings.wird, [id]: { ...wird, anchor } } })
                      }
                    >
                      {(open, current) => (
                        <SettingRow label="يُحسب من" onPress={open}>
                          <AppText variant="label" color={theme.accent}>
                            {current?.label} ‹
                          </AppText>
                        </SettingRow>
                      )}
                    </OptionPicker>

                    <SettingRow
                      label="الإزاحة"
                      hint="بالدقائق، والسالب يعني قبل الوقت"
                      last={index === WIRD_IDS.length - 1}
                    >
                      <Stepper
                        value={wird.offsetMinutes}
                        min={-120}
                        max={180}
                        step={15}
                        format={(v) =>
                          v === 0 ? 'عنده' : `${v > 0 ? '+' : '−'}${digits(Math.abs(v))}`
                        }
                        onChange={(offsetMinutes) =>
                          updateSettings({
                            wird: { ...settings.wird, [id]: { ...wird, offsetMinutes } },
                          })
                        }
                      />
                    </SettingRow>
                  </>
                ) : null}
              </React.Fragment>
            );
          })}
        </Collapsible>

        {/* ───────────────────────────────── العرض */}
        <Collapsible title="العرض" hint="المظهر والوقت والأرقام" defaultOpen>
          <SettingRow label="المظهر">
            <Segmented<ThemePreference>
              value={settings.themePreference}
              options={[
                { value: 'system', label: 'النظام' },
                { value: 'dark', label: 'ليلي' },
                { value: 'light', label: 'نهاري' },
              ]}
              onChange={(themePreference) => updateSettings({ themePreference })}
            />
          </SettingRow>

          <SettingRow label="نظام ٢٤ ساعة" hint={settings.use24h ? '١٨:٤٢' : '٦:٤٢ م'}>
            <Toggle
              label="نظام ٢٤ ساعة"
              value={settings.use24h}
              onChange={(use24h) => updateSettings({ use24h })}
            />
          </SettingRow>

          {/* الاسم وحده لا يوضّح الفرق، فنعرض شكل الرقمين جنباً إلى جنب */}
          <SettingRow label="شكل الأرقام">
            <Segmented<'arabic' | 'western'>
              value={settings.useArabicNumerals ? 'arabic' : 'western'}
              options={[
                { value: 'arabic', label: 'عربية ١٢٣' },
                { value: 'western', label: 'غربية 123' },
              ]}
              onChange={(v) => updateSettings({ useArabicNumerals: v === 'arabic' })}
            />
          </SettingRow>

          <SettingRow label="تعديل التاريخ الهجري" hint="اضبطه إن اختلف يوم عن تقويم بلدك" last>
            <Stepper
              value={settings.hijriOffset}
              min={-3}
              max={3}
              subject="التاريخ الهجري"
              format={(v) => (v === 0 ? '—' : `${v > 0 ? '+' : '−'}${digits(Math.abs(v))}`)}
              onChange={(hijriOffset) => updateSettings({ hijriOffset })}
            />
          </SettingRow>
        </Collapsible>

        {/* ───────────────────────────────── البيانات والخصوصية */}
        <Collapsible title="البيانات والخصوصية" hint="ما يُحفظ وأين">
          <View style={styles.groupPad}>
            <AppText variant="body" color={theme.textMuted}>
              كل ما تحفظه يبقى على جهازك: الموقع، والإعدادات، وموضع القراءة، والعلامات
              المرجعية، وعدّاد المسبحة. لا حساب، ولا خادم، ولا إرسال لأي بيانات.
            </AppText>

            <View style={[styles.statusRow, { flexDirection: rtlRow }]}>
              <AppText variant="body" color={theme.textMuted}>
                علامات مرجعية محفوظة
              </AppText>
              <AppText variant="label" color={theme.text}>
                {digits(settings.bookmarks.length)}
              </AppText>
            </View>

            <View style={[styles.statusRow, { flexDirection: rtlRow }]}>
              <AppText variant="body" color={theme.textMuted}>
                موضع القراءة
              </AppText>
              <AppText variant="label" color={theme.text}>
                {settings.lastRead ? 'محفوظ' : 'لا يوجد'}
              </AppText>
            </View>

            <Button
              label="مسح البيانات المحفوظة"
              variant="ghost"
              block
              onPress={confirmReset}
              accessibilityHint="يعيد كل الإعدادات إلى حالتها الأولى ويحذف العلامات وموضع القراءة"
            />
          </View>
        </Collapsible>

        {/* ───────────────────────────────── حول التطبيق */}
        <Collapsible title="حول التطبيق" hint="صلاتي — النسخة ١٫٠">
          <View style={styles.groupPad}>
            <AppText variant="body" color={theme.textMuted}>
              «صلاتي» يحسب مواقيت الصلاة على جهازك بمكتبة adhan، ويضمّ المصحف كاملاً
              بالرسم العثماني، وأذكار حصن المسلم، وأدعية قرآنية.
            </AppText>

            <View style={[styles.statusRow, { flexDirection: rtlRow }]}>
              <AppText variant="body" color={theme.textMuted}>
                نصّ المصحف
              </AppText>
              <AppText variant="label" color={theme.text}>
                تنزيل — الرسم العثماني
              </AppText>
            </View>

            <View style={[styles.statusRow, { flexDirection: rtlRow }]}>
              <AppText variant="body" color={theme.textMuted}>
                الأذكار
              </AppText>
              <AppText variant="label" color={theme.text}>
                حصن المسلم
              </AppText>
            </View>

            <View style={[styles.statusRow, { flexDirection: rtlRow }]}>
              <AppText variant="body" color={theme.textMuted}>
                المواقيت
              </AppText>
              <AppText variant="label" color={theme.text}>
                مكتبة adhan
              </AppText>
            </View>
          </View>
        </Collapsible>

        <AppText variant="caption" color={theme.textFaint} style={styles.footer}>
          تُحسب المواقيت على جهازك. لا يُرسل التطبيق أي بيانات إلى أي خادم.
        </AppText>
      </View>
      </ScrollView>

      <ManualLocationModal
        visible={manualOpen}
        onClose={() => setManualOpen(false)}
        onSubmit={async (latitude, longitude) => {
          setManualOpen(false);
          await setManualLocation(latitude, longitude);
        }}
      />
    </>
  );
}

// ────────────────────────────────────────────── إدخال الإحداثيات يدوياً

interface ManualLocationModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (latitude: number, longitude: number) => Promise<void>;
}

function ManualLocationModal({ visible, onClose, onSubmit }: ManualLocationModalProps) {
  const { theme, location } = useApp();
  const [lat, setLat] = useState(location ? String(location.latitude.toFixed(4)) : '');
  const [lng, setLng] = useState(location ? String(location.longitude.toFixed(4)) : '');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const latitude = Number(lat.trim());
    const longitude = Number(lng.trim());

    if (!isValidCoordinate(latitude, longitude)) {
      setError('أدخل خط عرض بين -٩٠ و٩٠، وخط طول بين -١٨٠ و١٨٠.');
      return;
    }

    setError(null);
    void onSubmit(latitude, longitude);
  };

  const inputStyle = [
    styles.input,
    { borderColor: theme.border, color: theme.text, backgroundColor: theme.surface },
  ];

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="إغلاق"
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalWrapper}
      >
        <View
          role="dialog"
          aria-modal
          aria-label="إدخال الموقع يدوياً"
          style={[styles.sheet, { backgroundColor: theme.sheet }]}
        >
          <View style={[styles.handle, { backgroundColor: theme.border }]} />

          <AppText variant="title" color={theme.text}>
            إدخال الموقع يدوياً
          </AppText>
          <AppText variant="caption" color={theme.textMuted} style={styles.paragraph}>
            استخدم هذا إن كان الـ GPS غير متاح. تجد إحداثيات مدينتك بالبحث عنها في الخرائط.
          </AppText>

          <AppText variant="label" color={theme.textMuted} style={styles.inputLabel}>
            خط العرض (Latitude)
          </AppText>
          <TextInput
            value={lat}
            onChangeText={setLat}
            keyboardType="numbers-and-punctuation"
            placeholder="21.4225"
            placeholderTextColor={theme.textFaint}
            style={inputStyle}
          />

          <AppText variant="label" color={theme.textMuted} style={styles.inputLabel}>
            خط الطول (Longitude)
          </AppText>
          <TextInput
            value={lng}
            onChangeText={setLng}
            keyboardType="numbers-and-punctuation"
            placeholder="39.8262"
            placeholderTextColor={theme.textFaint}
            style={inputStyle}
          />

          {error ? (
            <AppText variant="caption" color={theme.danger} style={styles.paragraph}>
              {error}
            </AppText>
          ) : null}

          <View style={[styles.buttonRow, { flexDirection: rtlRow }]}>
            <Button label="حفظ" onPress={submit} />
            <Button label="إلغاء" variant="ghost" onPress={onClose} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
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
    gap: spacing.md,
  },
  pageTitle: {
    marginBottom: spacing.xs,
  },
  groupPad: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  current: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.xs,
  },
  currentHead: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  blockLabel: {
    marginTop: spacing.xs,
  },
  support: {
    padding: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
  supportBody: {
    lineHeight: 22,
  },
  paragraph: {
    marginTop: spacing.sm,
  },
  buttonRow: {
    marginTop: spacing.lg,
    gap: spacing.sm,
    alignItems: 'center',
  },
  inlineAction: {
    padding: spacing.lg,
    alignItems: 'flex-end',
  },
  statusRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  footer: {
    textAlign: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  modalWrapper: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: radius.pill,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  inputLabel: {
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: 16,
    textAlign: 'left',
  },
});
