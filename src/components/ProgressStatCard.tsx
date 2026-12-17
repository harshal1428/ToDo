import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import type { ProgressSummary } from '../utils/progress';
import { AppText } from './AppText';
import { ProgressBar } from './ProgressBar';

interface ProgressStatCardProps {
  title: string;
  summary: ProgressSummary;
  onPress: () => void;
}

export function ProgressStatCard({ title, summary, onPress }: ProgressStatCardProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${summary.label}. ${summary.percent} percent. Open goals.`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
        pressed && { backgroundColor: theme.colors.surfaceMuted },
      ]}
    >
      <View style={styles.topRow}>
        <AppText variant="caption" tone="secondary">
          {title}
        </AppText>
        <AppText variant="caption" style={{ color: theme.colors.accent }}>
          {summary.percent}%
        </AppText>
      </View>
      <AppText variant="bodyStrong" style={styles.count}>
        {summary.done}/{summary.total}
      </AppText>
      <ProgressBar percent={summary.percent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 96,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  count: {
    marginTop: 8,
    marginBottom: 10,
  },
});
