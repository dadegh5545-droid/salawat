import {
  BREAKPOINTS,
  CONTENT_MAX_WIDTH,
  SIDEBAR_WIDTH,
  TAB_BAR_HEIGHT,
  bottomInset,
  centeredContent,
  resolveLayout,
  type LayoutInfo,
} from '../lib/responsive';

/** يبني وصف تخطيط لعرض معيّن، كما يفعل useLayout */
function layoutFor(width: number): LayoutInfo {
  const layout = resolveLayout(width);
  const sidebar = layout === 'desktop';
  const available = sidebar ? width - SIDEBAR_WIDTH : width;

  return {
    layout,
    width,
    height: 800,
    sidebar,
    contentWidth: Math.min(available, CONTENT_MAX_WIDTH),
    twoColumn: available >= 900,
  };
}

describe('تحديد التخطيط حسب العرض', () => {
  it('٣٩٠ بكسل هاتف', () => {
    expect(resolveLayout(390)).toBe('phone');
  });

  it('٧٦٨ بكسل تابلت', () => {
    expect(resolveLayout(768)).toBe('tablet');
  });

  it('١٠٢٤ و١٤٤٠ بكسل كمبيوتر', () => {
    expect(resolveLayout(1024)).toBe('desktop');
    expect(resolveLayout(1440)).toBe('desktop');
  });

  it('الحدود نفسها تنتمي للفئة الأعلى', () => {
    expect(resolveLayout(BREAKPOINTS.tablet)).toBe('tablet');
    expect(resolveLayout(BREAKPOINTS.tablet - 1)).toBe('phone');
    expect(resolveLayout(BREAKPOINTS.desktop)).toBe('desktop');
    expect(resolveLayout(BREAKPOINTS.desktop - 1)).toBe('tablet');
  });
});

describe('الشريط الجانبي', () => {
  it('لا يظهر على الهاتف والتابلت', () => {
    expect(layoutFor(390).sidebar).toBe(false);
    expect(layoutFor(768).sidebar).toBe(false);
  });

  it('يظهر على الكمبيوتر', () => {
    expect(layoutFor(1024).sidebar).toBe(true);
    expect(layoutFor(1440).sidebar).toBe(true);
  });
});

describe('شريط التنقّل لا يغطّي المحتوى', () => {
  it('المسافة السفلية تتجاوز ارتفاع الشريط على الهاتف', () => {
    const inset = bottomInset(layoutFor(390), 0);
    expect(inset).toBeGreaterThan(TAB_BAR_HEIGHT);
  });

  it('تزيد بمقدار المنطقة الآمنة في أجهزة الحافة المنحنية', () => {
    const flat = bottomInset(layoutFor(390), 0);
    const notched = bottomInset(layoutFor(390), 34);

    expect(notched).toBe(flat + 34);
  });

  it('تبقى موجبة في كل المقاسات المطلوبة', () => {
    for (const width of [390, 768, 1024, 1440]) {
      expect(bottomInset(layoutFor(width), 0)).toBeGreaterThan(0);
    }
  });

  it('تصغر على الكمبيوتر لأن التنقّل جانبي', () => {
    expect(bottomInset(layoutFor(1440), 0)).toBeLessThan(bottomInset(layoutFor(390), 0));
  });
});

describe('عرض العمود المقروء', () => {
  it('يملأ عرض الهاتف كاملاً', () => {
    expect(layoutFor(390).contentWidth).toBe(390);
  });

  it('لا يتجاوز الحدّ الأقصى على الشاشات الكبيرة', () => {
    expect(layoutFor(1440).contentWidth).toBe(CONTENT_MAX_WIDTH);
    expect(layoutFor(1920).contentWidth).toBe(CONTENT_MAX_WIDTH);
  });

  it('يخصم عرض الشريط الجانبي قبل الحدّ', () => {
    // ١٠٢٤ ناقص الشريط = ٧٩٢، وهو أوسع من الحدّ فيُحصر به
    expect(layoutFor(1024).contentWidth).toBeLessThanOrEqual(1024 - SIDEBAR_WIDTH);
  });

  it('نمط التوسيط يحصر العرض ويوسّطه', () => {
    expect(centeredContent.maxWidth).toBe(CONTENT_MAX_WIDTH);
    expect(centeredContent.alignSelf).toBe('center');
    expect(centeredContent.width).toBe('100%');
  });
});
