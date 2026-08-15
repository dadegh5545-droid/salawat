import React from 'react';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { TABS } from '../components/TabBar';
import { PATH_NAMES } from '../components/Icon';
import type { City } from '../lib/cities';

/**
 * سياق ثابت بدل AppProvider الحقيقي.
 *
 * المزوّد الحقيقي يقرأ التخزين ويسأل عن الأذونات ويحدّد الموقع عند
 * الإقلاع، وكلّها تحديثات حالة غير متزامنة تُفسد تصيير الاختبار.
 */
jest.mock('../state/AppContext', () => ({
  useApp: () => ({
    theme: jest.requireActual('../theme').themes.dark,
    settings: jest.requireActual('../lib/settings').DEFAULT_SETTINGS,
    updateSettings: jest.fn(),
    ready: true,
    location: null,
    locationStatus: 'idle',
    locationError: null,
    refreshLocation: jest.fn(),
    setManualLocation: jest.fn(),
    setCityLocation: jest.fn(),
    notificationPermission: 'granted',
    askNotificationPermission: jest.fn(),
    scheduleInfo: null,
    capabilities: {
      alerts: 'full',
      isWeb: false,
      isStandalone: false,
      isIOSBrowser: false,
      hasNotificationAPI: true,
      hasServiceWorker: false,
    },
  }),
}));

// eslint-disable-next-line import/first
import { CitySearch } from '../components/CitySearch';

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

afterEach(async () => {
  await cleanup();
});

/**
 * تصيير المكوّنات هنا محدود عمداً.
 *
 * `render` في هذا الإصدار من مكتبة الاختبار غير متزامن وتنظيفه بين
 * الاختبارات غير موثوق، فتتساقط تصييرات متتالية في الملف الواحد.
 * لذا نصيّر مرّة واحدة ونجمع كل ما نتحقّق منه في اختبار واحد، ونترك
 * تفاعل الواجهة الكامل لفحص المتصفّح الذي يجري على البناء الفعلي.
 */
describe('البحث عن مدينة', () => {
  it('يعرض المقترحات ويرشّح ويعيد المدينة كاملة', async () => {
    const selected: City[] = [];
    const { getByText, getByLabelText, queryByLabelText } = await render(
      <SafeAreaProvider initialMetrics={METRICS}>
        <CitySearch onSelect={(city) => selected.push(city)} />
      </SafeAreaProvider>,
    );

    // قبل الكتابة: مدن شائعة معروضة
    expect(getByText('مدن شائعة')).toBeTruthy();
    expect(getByLabelText('مكة المكرّمة، السعودية')).toBeTruthy();

    // حقل البحث موصوف لقارئ الشاشة
    const field = getByLabelText('ابحث عن مدينتك');
    expect(field.props.accessibilityHint).toMatch(/اسم المدينة/);

    // كل عنصر مدينة زرّ له تسمية منطوقة
    expect(getByLabelText('الرياض، السعودية').props.accessibilityRole).toBe('button');

    // الترشيح أثناء الكتابة — التصيير يلحق الكتابة فننتظره
    fireEvent.changeText(field, 'دبي');
    await waitFor(() => expect(queryByLabelText('لندن، بريطانيا')).toBeNull());
    expect(getByLabelText('دبي، الإمارات')).toBeTruthy();

    // الاختيار يعيد المدينة بإحداثياتها
    fireEvent.press(getByLabelText('دبي، الإمارات'));
    expect(selected).toHaveLength(1);
    expect(selected[0].name).toBe('دبي');
    expect(selected[0].latitude).toBeCloseTo(25.2048, 3);

    // البحث المتعثّر يشرح بالعربية
    // (تجاوز اختلاف التشكيل مُغطّى في اختبار searchCities الوحدوي)
    fireEvent.changeText(field, 'زززز');
    await waitFor(() => expect(getByText(/لا توجد مدينة بهذا الاسم/)).toBeTruthy());
  });
});

describe('تعريف شريط التنقّل', () => {
  it('خمسة تبويبات لكلٍّ مفتاح واسم عربي وأيقونة', () => {
    expect(TABS).toHaveLength(5);

    for (const tab of TABS) {
      expect(tab.key).toMatch(/^[a-z]+$/);
      expect(tab.label).toMatch(/[؀-ۿ]/);
      expect(tab.icon).toBeTruthy();
    }
  });

  it('لا يتكرّر مفتاح ولا اسم', () => {
    expect(new Set(TABS.map((t) => t.key)).size).toBe(TABS.length);
    expect(new Set(TABS.map((t) => t.label)).size).toBe(TABS.length);
  });

  it('كل أيقونة مستعملة معرّفة في مجموعة الأيقونات', () => {
    for (const tab of TABS) {
      expect(PATH_NAMES).toContain(tab.icon);
    }
  });
});
