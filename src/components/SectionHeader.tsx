import React, { useMemo } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme';
import { haptics } from '../utils/haptics';
import { AppText } from './AppText';
import { Icon } from './Icon';

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onAction,
  style,
}: SectionHeaderProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={[styles.row, style]}>
      <View style={styles.text}>
        <AppText variant="h3">{title}</AppText>
        {subtitle ? (
          <AppText variant="caption" tone="tertiary" style={styles.subtitle}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          hitSlop={10}
          onPress={() => {
            haptics.selection();
            onAction();
          }}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <AppText variant="labelStrong" tone="accent">
            {actionLabel}
          </AppText>
          <Icon
            name="chevron-forward"
            size={14}
            color={theme.colors.accent}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

function createStyles(theme: {
  spacing: { sm: number; md: number; lg: number };
}) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.md,
      gap: theme.spacing.md,
    },
    text: {
      flex: 1,
    },
    subtitle: {
      marginTop: 2,
    },
    action: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
      paddingVertical: 6,
    },
    pressed: {
      opacity: 0.6,
    },
  });
}
