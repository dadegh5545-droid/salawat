import React from 'react';
import { I18nManager, StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { fonts } from '../theme';

/**
 * اتجاه الصفوف البصري.
 *
 * إذا كان الجهاز نفسه بواجهة RTL فإن `row` يُعرض من اليمين لليسار أصلاً،
 * وإلا احتجنا `row-reverse`. هكذا يبقى الشكل واحداً على كل الأجهزة.
 */
export const rtlRow: 'row' | 'row-reverse' = I18nManager.isRTL ? 'row' : 'row-reverse';

export type TextVariant =
  | 'display'
  | 'title'
  | 'subtitle'
  | 'body'
  | 'label'
  | 'caption'
  | 'mono'
  | 'quran'
  | 'dhikr';

const variants: Record<TextVariant, TextStyle> = {
  display: { fontFamily: fonts.bold, fontSize: 44, lineHeight: 56 },
  title: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 34 },
  subtitle: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 28 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 26 },
  label: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 24 },
  caption: { fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 21 },
  // للأرقام المتغيّرة: أرقام ثابتة العرض حتى لا يهتزّ العدّ التنازلي
  mono: { fontFamily: fonts.bold, fontSize: 34, lineHeight: 44, fontVariant: ['tabular-nums'] },
  // النص القرآني: سطر مرتفع ليتّسع للتشكيل وعلامات الوقف دون تداخل
  quran: { fontFamily: fonts.quran, fontSize: 25, lineHeight: 58 },
  dhikr: { fontFamily: fonts.quran, fontSize: 21, lineHeight: 46 },
};

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
}

export function AppText({
  variant = 'body',
  color,
  style,
  ...rest
}: AppTextProps) {
  return <Text {...rest} style={[styles.base, variants[variant], color ? { color } : null, style]} />;
}

const styles = StyleSheet.create({
  base: {
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});
