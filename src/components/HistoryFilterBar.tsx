import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import type { AppTheme } from '../theme';
import type { TaskPeriod } from '../types/domain';
import type { TaskStatus } from '../utils/history';
import { AppText } from './AppText';
import { TextField } from './TextField';

export interface HistoryFilterBarProps {
  search: string;
  type: TaskPeriod | 'all';
  status: TaskStatus | 'all';
  onSearchChange: (value: string) => void;
  onTypeChange: (value: TaskPeriod | 'all') => void;
  onStatusChange: (value: TaskStatus | 'all') => void;
}

const TYPE_OPTIONS: Array<{ label: string; value: TaskPeriod | 'all' }> = [
  { label: 'All', value: 'all' },
  { label: 'Daily', value: 'daily' },
  { label: 'Weekly', value: 'weekly' },
  { label: 'Monthly', value: 'monthly' },
  { label: 'Yearly', value: 'yearly' },
];

const STATUS_OPTIONS: Array<{ label: string; value: TaskStatus | 'all' }> = [
  { label: 'All', value: 'all' },
  { label: 'Done', value: 'done' },
  { label: 'Missed', value: 'missed' },
];

export function HistoryFilterBar({
  search,
  type,
  status,
  onSearchChange,
  onTypeChange,
  onStatusChange,
}: HistoryFilterBarProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.container}>
      <TextField
        value={search}
        onChangeText={onSearchChange}
        placeholder="Search history by title"
      />
      <View style={styles.chipRow}>
        {TYPE_OPTIONS.map(option => (
          <Chip
            key={option.value}
            label={option.label}
            selected={type === option.value}
            onPress={() => onTypeChange(option.value)}
          />
        ))}
      </View>
      <View style={styles.chipRow}>
        <AppText variant="caption" tone="secondary" style={styles.statusLabel}>
          Status
        </AppText>
        {STATUS_OPTIONS.map(option => (
          <Chip
            key={option.value}
            label={option.label}
            selected={status === option.value}
            onPress={() => onStatusChange(option.value)}
          />
        ))}
      </View>
    </View>
  );
}

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        stylesChip.chip,
        selected
          ? { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent }
          : { backgroundColor: theme.colors.surfaceMuted, borderColor: theme.colors.border },
        pressed && { opacity: 0.7 },
      ]}
    >
      <AppText
        variant="caption"
        style={{ color: selected ? theme.colors.onAccent : theme.colors.textSecondary }}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const stylesChip = StyleSheet.create({
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
});

function createStyles(_theme: AppTheme) {
  return StyleSheet.create({
    container: {
      gap: 10,
      marginBottom: 12,
    },
    chipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 8,
    },
    statusLabel: {
      marginRight: 2,
    },
  });
}
