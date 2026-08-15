/**
 * أيقونات الواجهة — مرسومة بمسارات SVG بأسلوب واحد:
 * خطّ بسماكة موحّدة، أطراف مستديرة، ومربّع رسم 24×24.
 *
 * رسمناها هنا بدل استيراد مكتبة أيقونات كاملة: العدد قليل والأشكال بسيطة،
 * ومكتبة كاملة كانت ستضيف حجماً لا يقابله نفع.
 */

import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

export type IconName =
  | 'mosque'
  | 'book'
  | 'beads'
  | 'hands'
  | 'settings'
  | 'search'
  | 'location'
  | 'bookmark'
  | 'bookmarkFilled'
  | 'bell'
  | 'bellOff'
  | 'plus'
  | 'minus'
  | 'chevronDown'
  | 'chevronStart'
  | 'check'
  | 'close'
  | 'refresh'
  | 'download'
  | 'info';

interface IconProps {
  name: IconName;
  size?: number;
  color: string;
  /** الأيقونة زخرفية بجانب نصّ يشرحها — نخفيها عن قارئ الشاشة */
  decorative?: boolean;
  label?: string;
}

/** مسارات كل أيقونة داخل مربّع 24×24 */
const PATHS: Record<IconName, React.ReactNode> = {
  // قبّة ومئذنة — للمواقيت
  mosque: (
    <>
      <Path d="M4 20v-7a8 8 0 0 1 16 0v7" />
      <Path d="M2 20h20" />
      <Path d="M12 5V3" />
      <Path d="M9 20v-4a3 3 0 0 1 6 0v4" />
    </>
  ),
  // مصحف مفتوح
  book: (
    <>
      <Path d="M12 6.5C10.5 5 8.5 4.5 4 4.5v13c4.5 0 6.5.5 8 2 1.5-1.5 3.5-2 8-2v-13c-4.5 0-6.5.5-8 2Z" />
      <Path d="M12 6.5v13" />
    </>
  ),
  // مسبحة — للأذكار
  beads: (
    <>
      <Circle cx="12" cy="4.5" r="1.8" />
      <Circle cx="18" cy="7.5" r="1.8" />
      <Circle cx="19.5" cy="14" r="1.8" />
      <Circle cx="12" cy="19.5" r="1.8" />
      <Circle cx="4.5" cy="14" r="1.8" />
      <Circle cx="6" cy="7.5" r="1.8" />
    </>
  ),
  // كفّان مبسوطتان — للأدعية
  hands: (
    <>
      <Path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12" />
      <Path d="M16 13V5.5a1.5 1.5 0 0 0-3 0V12" />
      <Path d="M5 12.5c-1 2 0 5 2 6.5 1.5 1.2 3 1.5 5 1.5s3.5-.3 5-1.5c2-1.5 3-4.5 2-6.5" />
    </>
  ),
  settings: (
    <>
      <Circle cx="12" cy="12" r="3" />
      <Path d="M12 2.5v2.2M12 19.3v2.2M21.5 12h-2.2M4.7 12H2.5M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6M18.7 18.7l-1.6-1.6M6.9 6.9 5.3 5.3" />
    </>
  ),
  search: (
    <>
      <Circle cx="11" cy="11" r="6.5" />
      <Path d="m20 20-4.2-4.2" />
    </>
  ),
  location: (
    <>
      <Path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" />
      <Circle cx="12" cy="10" r="2.5" />
    </>
  ),
  bookmark: <Path d="M7 3.5h10a1 1 0 0 1 1 1V21l-6-4-6 4V4.5a1 1 0 0 1 1-1Z" />,
  bookmarkFilled: <Path d="M7 3.5h10a1 1 0 0 1 1 1V21l-6-4-6 4V4.5a1 1 0 0 1 1-1Z" fill="currentColor" />,
  bell: (
    <>
      <Path d="M18 9a6 6 0 1 0-12 0c0 5-2 6.5-2 6.5h16S18 14 18 9Z" />
      <Path d="M13.7 19.5a2 2 0 0 1-3.4 0" />
    </>
  ),
  bellOff: (
    <>
      <Path d="M18 9a6 6 0 0 0-8.5-5.5M6.2 6.2A6 6 0 0 0 6 9c0 5-2 6.5-2 6.5h12" />
      <Path d="M13.7 19.5a2 2 0 0 1-3.4 0" />
      <Path d="m3 3 18 18" />
    </>
  ),
  plus: <Path d="M12 5.5v13M5.5 12h13" />,
  minus: <Path d="M5.5 12h13" />,
  chevronDown: <Path d="m6 9.5 6 6 6-6" />,
  // سهم «رجوع» في واجهة عربية يشير يميناً
  chevronStart: <Path d="m9.5 6 6 6-6 6" />,
  check: <Path d="m5 12.5 5 5 9-11" />,
  close: <Path d="m6 6 12 12M18 6 6 18" />,
  refresh: (
    <>
      <Path d="M20 12a8 8 0 1 1-2.5-5.8" />
      <Path d="M20 4v4.5h-4.5" />
    </>
  ),
  download: (
    <>
      <Path d="M12 3.5v11M7.5 10.5 12 15l4.5-4.5" />
      <Path d="M4.5 17.5v1a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-1" />
    </>
  ),
  info: (
    <>
      <Circle cx="12" cy="12" r="8.5" />
      <Path d="M12 11v5.5M12 7.8v.2" />
    </>
  ),
};

/** أسماء الأيقونات المعرّفة — تُستعمل للتحقّق من أن كل أيقونة مطلوبة موجودة */
export const PATH_NAMES = Object.keys(PATHS) as IconName[];

export function Icon({ name, size = 22, color, decorative = true, label }: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      color={color}
      accessibilityRole={decorative ? 'none' : 'image'}
      accessibilityLabel={decorative ? undefined : label}
      aria-hidden={decorative}
    >
      {PATHS[name]}
    </Svg>
  );
}
