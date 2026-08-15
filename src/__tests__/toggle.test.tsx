/*
 * المفتاح: عنصر واحد بدور switch، لا اثنان.
 *
 * ملف مستقلّ — تصيير واحد لكل ملف (انظر heading.test.tsx).
 *
 * الانحدار الذي يحرسه: `Switch` في react-native-web يستهلك
 * `accessibilityLabel` ويضعه على `<input>` الحقيقي — وهو يحمل
 * `role=switch` وحالة `checked` من نفسه — ويسكب بقيّة الخصائص على الغلاف
 * الزخرفي. فتمرير `accessibilityRole` أو `accessibilityState` يُنتج
 * `div[role=switch]` ثانياً يستقبل التركيز بلا اسم، يقف عليه Tab وينطقه
 * قارئ الشاشة «مفتاح» بلا معنى.
 *
 * الازدواج لا يظهر في شجرة التصيير هنا لأنه من صنع طبقة الويب، فنفحص ما
 * نمرّره إلى `Switch` نفسه: هو الشرط الذي يحكم النتيجة في المتصفّح.
 */

import React from 'react';
import { Switch } from 'react-native';
import { render } from '@testing-library/react-native';

jest.mock('../state/AppContext', () => ({
  useApp: () => ({
    theme: jest.requireActual('../theme').themes.dark,
    settings: jest.requireActual('../lib/settings').DEFAULT_SETTINGS,
  }),
}));

// eslint-disable-next-line import/first
import { Toggle } from '../components/Controls';
// eslint-disable-next-line import/first
import { countRole } from './support/tree';

describe('مفتاح التشغيل', () => {
  it('يمرّر الاسم وحده إلى Switch، ولا يمرّر دوراً ولا حالة', () => {
    // `Toggle` لا يستعمل خطّافات غير `useApp` المموّه، فاستدعاؤه دالةً
    // يكشف ما يمرّره فعلاً — وهو ما لا تُظهره شجرة التصيير الأصلية
    const element = Toggle({
      label: 'نظام ٢٤ ساعة',
      value: false,
      onChange: jest.fn(),
    }) as React.ReactElement<Record<string, unknown>>;

    expect(element.type).toBe(Switch);
    expect(element.props.accessibilityLabel).toBe('نظام ٢٤ ساعة');

    // هذان هما سبب المفتاح الثاني بلا اسم
    expect(element.props.accessibilityRole).toBeUndefined();
    expect(element.props.accessibilityState).toBeUndefined();
    expect(element.props.role).toBeUndefined();
  });

  it(
    'مفتاحٌ واحد في الشجرة لا اثنان',
    async () => {
      const { root } = await render(
        <Toggle label="نظام ٢٤ ساعة" value={false} onChange={jest.fn()} />,
      );

      if (!root) throw new Error('لم يُصيَّر المفتاح');
      expect(countRole(root, 'switch')).toBe(1);
    },
    // مهلة صريحة: التصيير الحقيقي يتجاوز مهلة jest الافتراضية على خادم البناء
    30000,
  );
});
