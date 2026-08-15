/**
 * التجاوب مع حجم الشاشة.
 *
 * التطبيق أصلاً واجهة هاتف؛ على الشاشات الكبيرة نحصر المحتوى في عمود
 * بعرض مقروء بدل مطّه على العرض كاملاً، وننقل التنقّل إلى شريط جانبي.
 */

import { useWindowDimensions } from 'react-native';

export type Layout = 'phone' | 'tablet' | 'desktop';

/** حدود القياس — مأخوذة من مقاسات الأجهزة الشائعة */
export const BREAKPOINTS = {
  tablet: 700,
  desktop: 1024,
} as const;

/** أقصى عرض للعمود المقروء: أوسع من ذلك يصعّب تتبّع السطر */
export const CONTENT_MAX_WIDTH = 720;

/** عرض الشريط الجانبي على الشاشات الكبيرة */
export const SIDEBAR_WIDTH = 232;

/** ارتفاع شريط التنقّل السفلي تقريباً — يحرسه padding المحتوى */
export const TAB_BAR_HEIGHT = 64;

export interface LayoutInfo {
  layout: Layout;
  width: number;
  height: number;
  /** التنقّل جانبي بدل سفلي */
  sidebar: boolean;
  /** عرض العمود المتاح للمحتوى بعد خصم الشريط الجانبي */
  contentWidth: number;
  /** عمودان جنباً إلى جنب يتّسع لهما العرض */
  twoColumn: boolean;
}

export function resolveLayout(width: number): Layout {
  if (width >= BREAKPOINTS.desktop) return 'desktop';
  if (width >= BREAKPOINTS.tablet) return 'tablet';
  return 'phone';
}

export function useLayout(): LayoutInfo {
  const { width, height } = useWindowDimensions();
  const layout = resolveLayout(width);
  const sidebar = layout === 'desktop';
  const available = sidebar ? width - SIDEBAR_WIDTH : width;

  return {
    layout,
    width,
    height,
    sidebar,
    contentWidth: Math.min(available, CONTENT_MAX_WIDTH),
    // عمودان يحتاجان مساحة تكفي عمودَين مقروءَين دون ازدحام
    twoColumn: available >= 900,
  };
}

/**
 * المسافة السفلية الآمنة لكل شاشة.
 *
 * على الهاتف يعوم شريط التنقّل فوق المحتوى، فآخر عنصر يحتاج فسحة تحته
 * وإلا اختفى خلفه. على الشاشات الكبيرة التنقّل جانبي فتكفي فسحة صغيرة.
 */
export function bottomInset(info: LayoutInfo, safeAreaBottom: number): number {
  if (info.sidebar) return 32;
  return TAB_BAR_HEIGHT + safeAreaBottom + 24;
}

/**
 * يحصر محتوى قائمة أو تمرير في عمود مقروء وسط الشاشة.
 * يُدمج في contentContainerStyle، فيبقى الشريط الجانبي للتمرير ممتدّاً
 * على العرض كاملاً بينما يبقى النصّ في الوسط.
 */
export const centeredContent = {
  width: '100%',
  maxWidth: CONTENT_MAX_WIDTH,
  alignSelf: 'center',
} as const;
