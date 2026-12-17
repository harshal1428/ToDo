import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import type { AppTheme } from '../theme';
import { AppText } from './AppText';
import { Button } from './Button';
import { Icon, type IoniconName } from './Icon';

export interface EmptyStateProps {
  icon: IoniconName;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

export function EmptyState({
  icon,
  title,
  message,
  actionLabel,
  onAction,
  compact = false,
}: EmptyStateProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View
      style={[
        styles.container,
        { borderColor: theme.colors.border },
        compact && styles.compact,
      ]}
    >
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: theme.colors.accentSoft },
        ]}
      >
        <Icon name={icon} size={26} color={theme.colors.accent} />
      </View>
      <AppText variant="h3" align="center" style={styles.title}>
        {title}
      </AppText>
      <AppText
        variant="body"
        tone="secondary"
        align="center"
        style={styles.message}
      >
        {message}
      </AppText>
      {actionLabel && onAction ? (
        <Button
          label={actionLabel}
          onPress={onAction}
          variant="secondary"
          size="sm"
          style={styles.action}
        />
      ) : null}
    </View>
  );
}

function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    container: {
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.xl,
      borderWidth: 1,
      borderStyle: 'dashed',
      paddingHorizontal: theme.spacing.xxl,
      paddingVertical: 34,
    },
    compact: {
      paddingVertical: theme.spacing.xl,
    },
    iconCircle: {
      width: 56,
      height: 56,
      borderRadius: theme.radius.xl,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: theme.spacing.md,
    },
    title: {
      marginBottom: theme.spacing.xs,
    },
    message: {
      maxWidth: 280,
    },
    action: {
      marginTop: theme.spacing.lg,
    },
  });
}
