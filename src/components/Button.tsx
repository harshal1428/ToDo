import React, { useMemo } from 'react';
import {
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme';
import type { AppTheme } from '../theme';
import { haptics } from '../utils/haptics';
import { AppText } from './AppText';
import { Icon, type IoniconName } from './Icon';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'md' | 'sm';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  icon?: IoniconName;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function Button({
  label,
  onPress,
  icon,
  variant = 'primary',
  size = 'md',
  disabled = false,
  fullWidth = false,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const isPrimary = variant === 'primary';
  const isGhost = variant === 'ghost';

  const backgroundColor = isPrimary
    ? theme.colors.accent
    : isGhost
      ? 'transparent'
      : theme.colors.surfaceMuted;

  const contentColor = isPrimary
    ? theme.colors.onAccent
    : isGhost
      ? theme.colors.accent
      : theme.colors.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' ? styles.sm : styles.md,
        fullWidth && styles.fullWidth,
        { backgroundColor },
        !isGhost && { borderWidth: StyleSheet.hairlineWidth },
        !isGhost && {
          borderColor: isPrimary ? theme.colors.accent : theme.colors.border,
        },
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={18} color={contentColor} /> : null}
      <AppText
        variant="labelStrong"
        style={[styles.label, { color: contentColor }]}
        numberOfLines={1}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      borderRadius: theme.radius.md,
    },
    md: {
      minHeight: 50,
      paddingHorizontal: theme.spacing.xl,
    },
    sm: {
      minHeight: 42,
      paddingHorizontal: theme.spacing.lg,
    },
    fullWidth: {
      alignSelf: 'stretch',
    },
    label: {
      flexShrink: 1,
    },
    pressed: {
      opacity: 0.85,
      transform: [{ scale: 0.985 }],
    },
    disabled: {
      opacity: 0.45,
    },
  });
}
