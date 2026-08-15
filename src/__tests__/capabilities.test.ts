import { describeAlertSupport, type Capabilities } from '../lib/capabilities';

function caps(overrides: Partial<Capabilities> = {}): Capabilities {
  return {
    alerts: 'while-open',
    isWeb: true,
    isStandalone: false,
    isIOSBrowser: false,
    hasNotificationAPI: true,
    hasServiceWorker: true,
    ...overrides,
  };
}

describe('وصف دعم التنبيهات', () => {
  it('يَعِد بالتنبيه بعد الإغلاق حيث يصحّ ذلك فقط', () => {
    const full = describeAlertSupport(caps({ alerts: 'full', isWeb: false }));

    expect(full.tone).toBe('ok');
    expect(full.body).toMatch(/مغلق/);
  });

  it('لا يَعِد بالتنبيه بعد الإغلاق في المتصفّح', () => {
    const limited = describeAlertSupport(caps({ alerts: 'while-open' }));

    expect(limited.tone).toBe('limited');
    expect(limited.body).toMatch(/مفتوح/);
    // لا يجوز أن يوحي بأن التنبيه يصل والتطبيق مغلق
    expect(limited.body).not.toMatch(/يصلك في وقته وإن كان التطبيق مغلقاً/);
  });

  it('يرشد مستخدم iPhone إلى التثبيت على الشاشة الرئيسية', () => {
    const ios = describeAlertSupport(caps({ isIOSBrowser: true, isStandalone: false }));

    expect(ios.tone).toBe('limited');
    expect(ios.body).toMatch(/الشاشة الرئيسية/);
  });

  it('لا يكرّر إرشاد التثبيت بعد أن يُثبّت المستخدم التطبيق', () => {
    const installed = describeAlertSupport(caps({ isIOSBrowser: true, isStandalone: true }));

    expect(installed.body).not.toMatch(/إضافة إلى الشاشة الرئيسية/);
  });

  it('يقول صراحةً إن المتصفّح لا يدعم الإشعارات أصلاً', () => {
    const none = describeAlertSupport(caps({ alerts: 'none', hasNotificationAPI: false }));

    expect(none.tone).toBe('none');
    expect(none.title).toMatch(/غير مدعومة/);
  });

  it('كل الرسائل عربية وذات محتوى', () => {
    for (const alerts of ['full', 'while-open', 'none'] as const) {
      const described = describeAlertSupport(caps({ alerts }));
      expect(described.title).toMatch(/[؀-ۿ]/);
      expect(described.body.length).toBeGreaterThan(30);
    }
  });
});
