import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import type { AppTheme } from '../theme';
import type { Habit } from '../types/domain';
import type { HabitHeatmapDay, HeatmapStatus } from '../utils/history';
import { AppText } from './AppText';

interface HabitHeatmapProps {
  days: HabitHeatmapDay[];
  habits: Habit[];
  today: string;
  selectedDay: HabitHeatmapDay | null;
  onSelectDay: (day: HabitHeatmapDay | null) => void;
}

function statusColor(theme: AppTheme, status: HeatmapStatus): string {
  switch (status) {
    case 'full':
      return theme.colors.success;
    case 'partial':
      return theme.colors.warning;
    case 'missed':
      return theme.colors.danger;
    case 'none':
    default:
      return theme.colors.surfaceMuted;
  }
}

export function HabitHeatmap({
  days,
  habits,
  today,
  selectedDay,
  onSelectDay,
}: HabitHeatmapProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const weeks = useMemo(() => {
    const result: HabitHeatmapDay[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      result.push(days.slice(i, i + 7));
    }
    return result;
  }, [days]);

  const nameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const habit of habits) {
      map.set(habit.id, habit.title);
    }
    return map;
  }, [habits]);

  const selectedNames = selectedDay
    ? selectedDay.completedHabitIds.map(id => nameById.get(id) ?? 'Removed habit')
    : [];

  return (
    <View>
      <View style={styles.legendRow}>
        <LegendDot color={theme.colors.success} label="All" />
        <LegendDot color={theme.colors.warning} label="Some" />
        <LegendDot color={theme.colors.danger} label="Missed" />
        <LegendDot color={theme.colors.surfaceMuted} label="No data" />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.grid}>
          {weeks.map((week, weekIndex) => (
            <View key={`week-${weekIndex}`} style={styles.weekColumn}>
              {week.map(day => {
                const isSelected = selectedDay?.date === day.date;
                const isFuture = day.date > today;
                const borderWidth = isSelected ? 2 : StyleSheet.hairlineWidth;
                return (
                  <Pressable
                    key={day.date}
                    accessibilityRole="button"
                    accessibilityLabel={`${day.date}: ${day.status}`}
                    disabled={isFuture}
                    onPress={() =>
                      onSelectDay(isSelected ? null : day)
                    }
                    style={[
                      styles.cell,
                      {
                        backgroundColor: statusColor(theme, day.status),
                        borderColor: isSelected ? theme.colors.text : theme.colors.border,
                        borderWidth,
                      },
                    ]}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>

      {selectedDay ? (
        <View style={[styles.detail, { backgroundColor: theme.colors.surfaceMuted }]}>
          <AppText variant="labelStrong">
            {new Date(`${selectedDay.date}T00:00:00`).toLocaleDateString(undefined, {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </AppText>
          <AppText variant="caption" tone="secondary" style={styles.detailStatus}>
            {selectedDay.status === 'full'
              ? 'All habits completed'
              : selectedDay.status === 'partial'
                ? 'Some habits completed'
                : 'No habits completed'}
          </AppText>
          {selectedNames.length > 0 ? (
            <View style={styles.nameList}>
              {selectedNames.map((name, index) => (
                <AppText key={`${name}-${index}`} variant="caption" tone="success">
                  • {name}
                </AppText>
              ))}
            </View>
          ) : null}
        </View>
      ) : (
        <AppText variant="caption" tone="tertiary" style={styles.hint}>
          Tap a day to see which habits were completed.
        </AppText>
      )}
    </View>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  const styles = useMemo(() => StyleSheet.create({
    legendItem: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: 4,
    },
    legendDot: {
      width: 10,
      height: 10,
      borderRadius: 3,
    },
  }), []);

  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <AppText variant="caption" tone="secondary">
        {label}
      </AppText>
    </View>
  );
}

function createStyles(_theme: AppTheme) {
  return StyleSheet.create({
    legendRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      marginBottom: 12,
    },
    legendItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    legendDot: {
      width: 10,
      height: 10,
      borderRadius: 3,
    },
    grid: {
      flexDirection: 'row',
      gap: 4,
      paddingVertical: 2,
    },
    weekColumn: {
      gap: 4,
    },
    cell: {
      width: 18,
      height: 18,
      borderRadius: 4,
    },
    hint: {
      marginTop: 10,
    },
    detail: {
      marginTop: 12,
      padding: 12,
      borderRadius: 14,
    },
    detailStatus: {
      marginTop: 2,
    },
    nameList: {
      marginTop: 8,
      gap: 2,
    },
  });
}
