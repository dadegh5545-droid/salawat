import React from 'react';
import { render } from '@testing-library/react-native';

/**
 * ملف مستقلّ عمداً: `render` في هذا الإصدار من مكتبة الاختبار غير
 * متزامن، وتصيير ثانٍ في الملف نفسه يسقط. فلكل تصيير ملفه.
 */
jest.mock('../state/AppContext', () => ({
  useApp: () => ({
    theme: jest.requireActual('../theme').themes.dark,
    settings: jest.requireActual('../lib/settings').DEFAULT_SETTINGS,
  }),
}));

// eslint-disable-next-line import/first
import { AppText } from '../components/AppText';

describe('العناوين الدلالية', () => {
  it('العنوان يحمل دور heading ومستواه، والنصّ العادي لا', async () => {
    const { getByText } = await render(
      <>
        <AppText variant="title" color="#fff" heading={1}>
          صلاتي
        </AppText>
        <AppText variant="subtitle" color="#fff" heading={2}>
          المصحف
        </AppText>
        <AppText color="#fff">نصّ عادي</AppText>
      </>,
    );

    // react-native-web يصيّر <h1>/<h2> من هذين، وعليهما يبني قارئ
    // الشاشة خريطة الصفحة
    expect(getByText('صلاتي').props.role).toBe('heading');
    expect(getByText('صلاتي').props['aria-level']).toBe(1);
    expect(getByText('المصحف').props['aria-level']).toBe(2);

    // ولا نُغرق الصفحة بعناوين: النصّ العادي يبقى بلا دور
    expect(getByText('نصّ عادي').props.role).toBeUndefined();
  });
});
