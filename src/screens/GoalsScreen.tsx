import React, { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { GoalCard } from '../components/GoalCard';
import { HabitStatsCard } from '../components/HabitStatsCard';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { WeeklyGoalChart } from '../components/WeeklyGoalChart';
import { useGoalsStore } from '../store/useGoalsStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { useTheme, type AppTheme } from '../theme';
import { formatDisplayDate } from '../utils/date';
import { buildWeeklyChart } from '../utils/goals';

function rangeLabel(period: 'weekly' | 'monthly' | 'yearly', start: string, end: string, offset: number): string {
  if (period === 'yearly') {
    return start.slice(0, 4);
  }
  if (period === 'monthly') {
    return new Date(`${start}T00:00:00`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }
  if (offset === 0) return 'This week';
  if (offset === -1) return 'Last week';
  return `${formatDisplayDate(start)} - ${formatDisplayDate(end)}`;
}

export function GoalsScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const threshold = useSettingsStore(state => state.goalThreshold);
  const weekly = useGoalsStore(s => s.weekly);
  const monthly = useGoalsStore(s => s.monthly);
  const yearly = useGoalsStore(s => s.yearly);
  const chart = useGoalsStore(s => s.chart);
  const currentStreak = useGoalsStore(s => s.currentStreak);
  const bestStreak = useGoalsStore(s => s.bestStreak);
  const weeklyHabitRate = useGoalsStore(s => s.weeklyHabitRate);
  const monthlyHabitRate = useGoalsStore(s => s.monthlyHabitRate);
  const loading = useGoalsStore(s => s.loading);
  const refresh = useGoalsStore(s => s.refresh);
  const shift = useGoalsStore(s => s.shift);
  const setOffset = useGoalsStore(s => s.setOffset);
  const offset = weekly.offset;

  const doRefresh = useCallback(() => refresh(threshold), [refresh, threshold]);

  useFocusEffect(
    useCallback(() => {
      doRefresh();
    }, [doRefresh]),
  );

  React.useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') doRefresh();
    });
    return () => sub.remove();
  }, [doRefresh]);

  const chartPoints = useMemo(
    () => buildWeeklyChart(chart, chart.map(c => ({ done: c.done, total: c.total }))),
    [chart],
  );

  return (
    <Screen title="Goals" subtitle="Progress, streaks and consistency" scroll={false}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={doRefresh} tintColor={theme.colors.accent} />
        }
      >
        <Animated.View entering={FadeInDown.duration(300)} style={styles.switcher}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous period"
            onPress={() => shift(-1)}
            style={({ pressed }) => [styles.arrowButton, pressed && styles.pressed]}
          >
            <Icon name="chevron-back" size={18} color={theme.colors.accent} />
          </Pressable>
          <View style={styles.switcherLabel}>
            <AppText variant="labelStrong" tone="accent" align="center">
              {rangeLabel('weekly', weekly.range.startDate, weekly.range.endDate, offset)}
            </AppText>
            <AppText variant="caption" tone="secondary" align="center">
              Browsing past weeks, months and years
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next period"
            disabled={offset >= 0}
            onPress={() => shift(1)}
            style={({ pressed }) => [
              styles.arrowButton,
              offset >= 0 && styles.disabledArrow,
              pressed && styles.pressed,
            ]}
          >
            <Icon name="chevron-forward" size={18} color={theme.colors.accent} />
          </Pressable>
        </Animated.View>

        <Pressable onPress={() => setOffset(0)} style={styles.todayButton}>
          <AppText variant="caption" tone="accent">Jump to current period</AppText>
        </Pressable>

        {loading ? (
          <Card style={styles.loadingCard}>
            <ActivityIndicator color={theme.colors.accent} />
          </Card>
        ) : null}

        <SectionHeader title="Task goals" style={styles.section} subtitle={`Achieved at ${threshold}% or more`} />
        <GoalCard
          title="This week"
          subtitle={rangeLabel('weekly', weekly.range.startDate, weekly.range.endDate, offset)}
          summary={weekly.summary}
          threshold={threshold}
        />
        <GoalCard
          title="This month"
          subtitle={rangeLabel('monthly', monthly.range.startDate, monthly.range.endDate, offset)}
          summary={monthly.summary}
          threshold={threshold}
        />
        <GoalCard
          title="This year"
          subtitle={rangeLabel('yearly', yearly.range.startDate, yearly.range.endDate, offset)}
          summary={yearly.summary}
          threshold={threshold}
        />

        <SectionHeader title="Habits" style={styles.section} subtitle="Streaks and completion rate" />
        <HabitStatsCard
          currentStreak={currentStreak}
          bestStreak={bestStreak}
          weeklyRate={weeklyHabitRate}
          monthlyRate={monthlyHabitRate}
        />

        <SectionHeader title="Trends" style={styles.section} />
        <WeeklyGoalChart points={chartPoints} threshold={threshold} />
      </ScrollView>
    </Screen>
  );
}

function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    content: { paddingBottom: 32 },
    switcher: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 6,
    },
    arrowButton: {
      width: 40,
      height: 40,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surfaceMuted,
    },
    disabledArrow: { opacity: 0.35 },
    pressed: { opacity: 0.7 },
    switcherLabel: { flex: 1 },
    todayButton: { alignSelf: 'center', paddingVertical: 4, marginBottom: 8 },
    section: { marginTop: 18 },
    loadingCard: { minHeight: 80, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  });
}
