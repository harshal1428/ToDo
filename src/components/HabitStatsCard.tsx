import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import type { HabitCompletionRate } from '../repositories/habitRepository';
import { AppText } from './AppText';
import { Card } from './Card';
import { Icon } from './Icon';
import { ProgressBar } from './ProgressBar';

interface HabitStatsCardProps {
  currentStreak: number;
  bestStreak: number;
  weeklyRate: HabitCompletionRate;
  monthlyRate: HabitCompletionRate;
}

export function HabitStatsCard({
  currentStreak,
  bestStreak,
  weeklyRate,
  monthlyRate,
}: HabitStatsCardProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <Card>
      <AppText variant="h3">Habit stats</AppText>
      <View style={styles.streaks}>
        <View style={styles.streakBox}>
          <Icon name="flame" size={18} color={theme.colors.warning} />
          <AppText variant="display">{currentStreak}</AppText>
          <AppText variant="caption" tone="secondary">Current streak</AppText>
        </View>
        <View style={styles.streakBox}>
          <Icon name="trophy-outline" size={18} color={theme.colors.accent} />
          <AppText variant="display">{bestStreak}</AppText>
          <AppText variant="caption" tone="secondary">Best streak</AppText>
        </View>
      </View>
      <RateRow title="This week" rate={weeklyRate} />
      <RateRow title="This month" rate={monthlyRate} />
    </Card>
  );
}

function RateRow({ title, rate }: { title: string; rate: HabitCompletionRate }) {
  const { theme } = useTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        rateRow: { marginTop: theme.spacing.md },
        rateHeader: {
          flexDirection: 'row' as const,
          justifyContent: 'space-between' as const,
          marginBottom: theme.spacing.sm,
        },
      }),
    [theme],
  );
  return (
    <View style={styles.rateRow}>
      <View style={styles.rateHeader}>
        <AppText variant="labelStrong">{title}</AppText>
        <AppText variant="label" tone="secondary">
          {rate.completed}/{rate.possible} · {rate.percent}%
        </AppText>
      </View>
      <ProgressBar percent={rate.percent} />
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>['theme']) {
  return StyleSheet.create({
    streaks: {
      flexDirection: 'row',
      gap: theme.spacing.md,
      marginTop: theme.spacing.md,
      marginBottom: theme.spacing.md,
    },
    streakBox: {
      flex: 1,
      alignItems: 'center',
      padding: theme.spacing.md,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.colors.surfaceMuted,
    },
    rateRow: {
      marginTop: theme.spacing.md,
    },
    rateHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.sm,
    },
  });
}
