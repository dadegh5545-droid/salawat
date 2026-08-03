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
import { Card } from '../components/Card';
import { Button, OptionPicker, Segmented, SettingRow, Stepper, Toggle } from '../components/Controls';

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
    notificationPermission,
    askNotificationPermission,
    scheduleInfo,
  } = useApp();

  const insets = useSafeAreaInsets();
  const [manualOpen, setManualOpen] = useState(false);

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

  return (
    <>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.lg, paddingBottom: spacing.xxl * 3 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <AppText variant="title" color={theme.text} style={styles.pageTitle}>
          الإعدادات
        </AppText>

        {/* ───────────────────────────────── الموقع */}
        <Card title="الموقع">
          <AppText variant="subtitle" color={theme.text}>
            {location ? describeLocation(location, settings.useArabicNumerals) : 'غير محدّد'}
          </AppText>

          {location ? (
            <AppText variant="caption" color={theme.textMuted}>
              {digits(location.latitude.toFixed(4))}، {digits(location.longitude.toFixed(4))}
              {location.manual ? ' · أُدخل يدوياً' : ' · من الـ GPS'}
            </AppText>
          ) : null}

          {locationError ? (
            <AppText variant="caption" color={theme.danger} style={styles.paragraph}>
              {locationError}
            </AppText>
          ) : null}

          <View style={[styles.buttonRow, { flexDirection: rtlRow }]}>
            {locationStatus === 'loading' ? (
              <ActivityIndicator color={theme.accent} />
            ) : (
              <>
                <Button label="تحديد تلقائي" onPress={() => void refreshLocation()} />
                <Button label="إدخال يدوي" variant="ghost" onPress={() => setManualOpen(true)} />
              </>
            )}
          </View>
        </Card>

        {/* ───────────────────────────────── طريقة الحساب */}
        <Card title="طريقة الحساب" padded={false}>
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
        </Card>

        {/* ───────────────────────────────── تعديل المواقيت */}
        <Card title="تعديل المواقيت (بالدقائق)" padded={false}>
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
        </Card>

        {/* ───────────────────────────────── الإشعارات */}
        <Card title="الإشعارات" padded={false}>
          {PRAYER_KEYS.map((key) => (
            <SettingRow
              key={key}
              label={PRAYER_META[key].name}
              hint={PRAYER_META[key].note}
            >
              <Toggle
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
            last
          >
            <Stepper
              value={settings.reminderMinutes}
              min={0}
              max={45}
              step={5}
              format={(v) => (v === 0 ? 'لا' : `${digits(v)} د`)}
              onChange={(reminderMinutes) => updateSettings({ reminderMinutes })}
            />
          </SettingRow>
        </Card>

        {/* ───────────────────────────────── الأوراد اليومية */}
        <Card title="الأوراد اليومية" padded={false}>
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
        </Card>

        {/* ───────────────────────────────── حالة الجدولة */}
        <Card title="حالة التنبيهات">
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

          <View style={styles.inlineAction}>
            <Button
              label={notificationPermission === 'granted' ? 'تجربة الإشعار' : 'السماح بالإشعارات'}
              variant="ghost"
              onPress={() => void handleTestNotification()}
            />
          </View>
        </Card>

        {/* ───────────────────────────────── العرض */}
        <Card title="العرض" padded={false}>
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
            <Toggle value={settings.use24h} onChange={(use24h) => updateSettings({ use24h })} />
          </SettingRow>

          <SettingRow label="الأرقام العربية" hint={settings.useArabicNumerals ? '١٢٣' : '123'}>
            <Toggle
              value={settings.useArabicNumerals}
              onChange={(useArabicNumerals) => updateSettings({ useArabicNumerals })}
            />
          </SettingRow>

          <SettingRow
            label="تعديل التاريخ الهجري"
            hint="اضبطه إن اختلف يوم عن تقويم بلدك"
            last
          >
            <Stepper
              value={settings.hijriOffset}
              min={-3}
              max={3}
              format={(v) => (v === 0 ? '—' : `${v > 0 ? '+' : '−'}${digits(Math.abs(v))}`)}
              onChange={(hijriOffset) => updateSettings({ hijriOffset })}
            />
          </SettingRow>
        </Card>

        <AppText variant="caption" color={theme.textFaint} style={styles.footer}>
          تُحسب المواقيت على جهازك بمكتبة adhan. لا يُرسل التطبيق أي بيانات إلى أي خادم.
        </AppText>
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
      <Pressable style={styles.backdrop} onPress={onClose} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalWrapper}
      >
        <View style={[styles.sheet, { backgroundColor: theme.sheet }]}>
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
  },
  pageTitle: {
    marginBottom: spacing.lg,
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
