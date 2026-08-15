/*
 * النافذة المنبثقة: حاويةٌ بدور dialog، وخلفيةٌ لها دور واسم.
 *
 * ملف مستقلّ — تصيير واحد لكل ملف (انظر heading.test.tsx).
 *
 * الانحدار الذي يحرسه: حاوية بلا `role="dialog"` تُقرأ صندوقاً بلا معنى،
 * ولا يعرف قارئ الشاشة أن ما خلفها محجوب. والخلفية التي تُغلق النافذة
 * بالنقر تبقى `div` لا يصلها Tab ما لم تحمل دوراً واسماً.
 *
 * نفحص `toJSON()` لا `root`: الأخير يُلتقط عند أوّل تصيير فيصير قديماً
 * بعد فتح النافذة، بينما `toJSON()` يعطي الشجرة الحيّة.
 */

import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

jest.mock('../state/AppContext', () => ({
  useApp: () => ({
    theme: jest.requireActual('../theme').themes.dark,
    settings: jest.requireActual('../lib/settings').DEFAULT_SETTINGS,
  }),
}));

// eslint-disable-next-line import/first
import { Button, OptionPicker } from '../components/Controls';
// eslint-disable-next-line import/first
import {
  findLabel,
  findRole,
  nestedInteractive,
  unnamedInteractive,
  type TreeNode,
} from './support/tree';

/**
 * مهلة صريحة: تصيير مكوّن حقيقي ثم فتح نافذة يتجاوز مهلة jest الافتراضية
 * (٥ ثوانٍ) على خادم البناء وإن كفَته ثانيتان محلياً.
 */
const SLOW = 30000;

describe('النافذة المنبثقة', () => {
  it(
    'حاويةٌ بدور dialog مسمّاة، وخلفيةٌ لها دور، ولا زرّ داخل زرّ',
    async () => {
      const { toJSON, getByLabelText } = await render(
        <OptionPicker
          title="حساب المواقيت"
          value="makkah"
          options={[
            { value: 'makkah', label: 'أم القرى', hint: 'المعتمدة في السعودية' },
            { value: 'mwl', label: 'رابطة العالم الإسلامي' },
          ]}
          onChange={jest.fn()}
        >
          {(open) => <Button label="افتح" onPress={open} />}
        </OptionPicker>,
      );

      // Modal لا يصيّر محتواه وهو مغلق، فنفتحه أوّلاً
      fireEvent.press(getByLabelText('افتح'));
      await waitFor(() =>
        expect(findRole(toJSON() as unknown as TreeNode, 'dialog')).toBeDefined(),
      );

      const tree = toJSON() as unknown as TreeNode;

      // ── الحاوية نافذة حوار مسمّاة
      const dialog = findRole(tree, 'dialog');
      expect(dialog?.props?.['aria-label']).toBe('حساب المواقيت');
      expect(dialog?.props?.['aria-modal']).toBe(true);

      // ── الخلفية تُغلق بالنقر، فلها دور واسم وإلّا لم يصلها Tab.
      // نقرأها من الشجرة لا باستعلام الوصول: `aria-modal` يُخفي ما خارج
      // النافذة عن قارئ الشاشة، وهو الصحيح، لكنّنا نتحقّق من البنية.
      const backdrop = findLabel(tree, 'إغلاق حساب المواقيت');
      expect(backdrop).toBeDefined();
      expect(backdrop?.props?.accessibilityRole).toBe('button');

      // ── ولا انحدار في البنية داخل النافذة المفتوحة
      expect(nestedInteractive(tree)).toEqual([]);
      expect(unnamedInteractive(tree)).toEqual([]);
    },
    SLOW,
  );
});
