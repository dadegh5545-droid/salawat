/*
 * بطاقة العلامة المرجعية: بنيتها وسلوكها.
 *
 * ملف مستقلّ عمداً — `render` غير متزامن في هذا الإصدار وتصيير ثانٍ في
 * الملف نفسه يسقط، فنصيّر مرّة ونجمع كل ما نتحقّق منه.
 *
 * ما لا يُفحص هنا: انتقال التركيز بعد الحذف. السياق هنا ثابت فلا تتغيّر
 * القائمة بعد `updateSettings`، ونقلُ التركيز يقع بعد إعادة الرسم.
 * موضعه فحص المتصفّح على البناء الفعلي.
 */

import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const mockUpdateSettings = jest.fn();

jest.mock('../state/AppContext', () => ({
  useApp: () => ({
    theme: jest.requireActual('../theme').themes.dark,
    settings: {
      ...jest.requireActual('../lib/settings').DEFAULT_SETTINGS,
      bookmarks: [
        { surah: 1, verse: 1, at: 1 },
        { surah: 2, verse: 255, at: 2 },
      ],
    },
    updateSettings: mockUpdateSettings,
  }),
}));

// eslint-disable-next-line import/first
import { BookmarksView } from '../screens/QuranScreen';
// eslint-disable-next-line import/first
import { allNodes, nestedInteractive, unnamedInteractive } from './support/tree';

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

/** مهلة صريحة: التصيير الحقيقي يتجاوز مهلة jest الافتراضية على خادم البناء */
const SLOW = 30000;

describe('بطاقة العلامة المرجعية', () => {
  it(
    'بطاقةٌ غير تفاعلية فيها زرّان أخوان، ولكلٍّ اسمه وفعله',
    async () => {
      const opened: { surah: number; verse: number | undefined }[] = [];

      const { getByLabelText, getByText, root } = await render(
        <SafeAreaProvider initialMetrics={METRICS}>
          <BookmarksView
            onOpen={(surah, verse) => opened.push({ surah: surah.number, verse })}
            onBack={jest.fn()}
          />
        </SafeAreaProvider>,
      );

      if (!root) throw new Error('لم تُصيَّر الشاشة');

      // ── البنية
      expect(nestedInteractive(root)).toEqual([]);
      expect(unnamedInteractive(root)).toEqual([]);

      // البطاقة حاوية article لا زرّ
      const cards = allNodes(root).filter((node) => node.props?.role === 'article');
      expect(cards).toHaveLength(2);
      for (const card of cards) {
        expect(card.props?.accessibilityRole).toBeUndefined();
        expect(card.props?.onPress).toBeUndefined();
      }

      // ── زرّ الفتح يضمّ اسم السورة ونصّ الآية معاً، فأيّهما نُقر فُتح الموضع
      const open = getByLabelText('فتح الفاتحة عند الآية 1');
      expect(open.props.accessibilityRole).toBe('button');

      const inOpen = allNodes(open);
      const nameLine = getByText(/الفاتحة · الآية/);
      const verseLine = getByText(/ٱلْحَمْدُ|بِسْمِ|رَبِّ/);
      expect(inOpen).toContain(nameLine);
      expect(inOpen).toContain(verseLine);

      // ── زرّ الإزالة أخٌ مستقلّ، لا ابنٌ لزرّ الفتح
      const removeButton = getByLabelText('إزالة علامة الفاتحة الآية 1');
      expect(removeButton.props.accessibilityRole).toBe('button');
      expect(inOpen).not.toContain(removeButton);

      // ── الأفعال منفصلة: الفتح يفتح فقط، والإزالة تحذف فقط
      fireEvent.press(open);
      expect(opened).toEqual([{ surah: 1, verse: 1 }]);
      expect(mockUpdateSettings).not.toHaveBeenCalled();

      fireEvent.press(removeButton);
      expect(opened).toHaveLength(1); // لم يفتح شيئاً
      expect(mockUpdateSettings).toHaveBeenCalledTimes(1);

      // حُذفت الفاتحة وحدها وبقيت البقرة
      const next = mockUpdateSettings.mock.calls[0][0].bookmarks;
      expect(next).toHaveLength(1);
      expect(next[0]).toMatchObject({ surah: 2, verse: 255 });
    },
    SLOW,
  );
});
