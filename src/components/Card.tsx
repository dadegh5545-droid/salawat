import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { useApp } from '../state/AppContext';
import { radius, spacing } from '../theme';
import { AppText } from './AppText';

interface CardProps extends ViewProps {
  /** عنوان اختياري يُعرض فوق البطاقة */
  title?: string;
  padded?: boolean;
}

export function Card({ title, padded = true, style, children, ...rest }: CardProps) {
  const { theme } = useApp();

  return (
    <View style={styles.wrapper}>
      {title ? (
        <AppText variant="label" color={theme.textMuted} style={styles.title}>
          {title}
        </AppText>
      ) : null}

      <View
        {...rest}
        style={[
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            padding: padded ? spacing.lg : 0,
          },
          theme.shadow,
          style,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.lg,
  },
  title: {
    marginBottom: spacing.sm,
    marginHorizontal: spacing.xs,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
});
