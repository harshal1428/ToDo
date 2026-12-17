import React, { useMemo, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme';
import type { AppTheme } from '../theme';

export type CardTone = 'surface' | 'muted' | 'accent';

export interface CardProps {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  tone?: CardTone;
  /** Adds the soft floating shadow. Defaults to true. */
  elevated?: boolean;
}

export function Card({
  children,
  style,
  padded = true,
  tone = 'surface',
  elevated = true,
}: CardProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const backgroundColor =
    tone === 'surface'
      ? theme.colors.surface
      : tone === 'accent'
        ? theme.colors.accentSoft
        : theme.colors.surfaceMuted;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor, borderColor: theme.colors.border },
        padded && styles.padded,
        elevated && tone === 'surface' ? theme.shadow.card : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}

function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    card: {
      borderRadius: theme.radius.xl,
      borderWidth: StyleSheet.hairlineWidth,
    },
    padded: {
      padding: 18,
    },
  });
}
