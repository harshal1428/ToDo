import React from 'react';
import {
  StyleSheet,
  Text,
  type TextProps,
  type TextStyle,
} from 'react-native';
import { useTheme, type AppTheme } from '../theme';

export type TextVariant =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'body'
  | 'bodyStrong'
  | 'label'
  | 'labelStrong'
  | 'caption'
  | 'overline';

export type TextTone =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'accent'
  | 'inverse'
  | 'success'
  | 'danger'
  | 'warning';

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  tone?: TextTone;
  align?: TextStyle['textAlign'];
}

function getVariantStyle(theme: AppTheme, variant: TextVariant): TextStyle {
  switch (variant) {
    case 'display':
      return {
        fontSize: theme.fontSize.display,
        lineHeight: 38,
        fontWeight: theme.fontWeight.heavy,
        letterSpacing: -0.8,
      };
    case 'h1':
      return {
        fontSize: theme.fontSize.xxl,
        lineHeight: 32,
        fontWeight: theme.fontWeight.bold,
        letterSpacing: -0.5,
      };
    case 'h2':
      return {
        fontSize: theme.fontSize.xl,
        lineHeight: 26,
        fontWeight: theme.fontWeight.bold,
        letterSpacing: -0.3,
      };
    case 'h3':
      return {
        fontSize: theme.fontSize.lg,
        lineHeight: 22,
        fontWeight: theme.fontWeight.semibold,
        letterSpacing: -0.2,
      };
    case 'body':
      return {
        fontSize: theme.fontSize.md,
        lineHeight: 21,
        fontWeight: theme.fontWeight.regular,
      };
    case 'bodyStrong':
      return {
        fontSize: theme.fontSize.md,
        lineHeight: 21,
        fontWeight: theme.fontWeight.semibold,
      };
    case 'label':
      return {
        fontSize: theme.fontSize.sm,
        lineHeight: 18,
        fontWeight: theme.fontWeight.medium,
      };
    case 'labelStrong':
      return {
        fontSize: theme.fontSize.sm,
        lineHeight: 18,
        fontWeight: theme.fontWeight.bold,
      };
    case 'caption':
      return {
        fontSize: theme.fontSize.xs,
        lineHeight: 15,
        fontWeight: theme.fontWeight.medium,
      };
    case 'overline':
      return {
        fontSize: theme.fontSize.xs,
        lineHeight: 14,
        fontWeight: theme.fontWeight.bold,
        letterSpacing: 0.9,
        textTransform: 'uppercase',
      };
  }
}

function getToneColor(theme: AppTheme, tone: TextTone): string {
  const { colors } = theme;
  switch (tone) {
    case 'secondary':
      return colors.textSecondary;
    case 'tertiary':
      return colors.textTertiary;
    case 'accent':
      return colors.accent;
    case 'inverse':
      return colors.onAccent;
    case 'success':
      return colors.success;
    case 'danger':
      return colors.danger;
    case 'warning':
      return colors.warning;
    case 'primary':
    default:
      return colors.text;
  }
}

export function AppText({
  variant = 'body',
  tone = 'primary',
  align,
  style,
  children,
  ...rest
}: AppTextProps) {
  const { theme } = useTheme();
  return (
    <Text
      {...rest}
      style={[
        styles.base,
        getVariantStyle(theme, variant),
        { color: getToneColor(theme, tone) },
        align ? { textAlign: align } : null,
        style,
      ]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    includeFontPadding: false,
  },
});
