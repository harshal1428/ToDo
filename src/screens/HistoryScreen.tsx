import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  RefreshControl,
  SectionList,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { HabitHeatmap } from '../components/HabitHeatmap';
import { HistoryFilterBar } from '../components/HistoryFilterBar';
import { HistoryListEmpty } from '../components/HistoryListEmpty';
import { HistoryListFooterLoading } from '../components/HistoryListFooterLoading';
import { HistoryTaskRow } from '../components/HistoryTaskRow';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { Snackbar } from '../components/Snackbar';
import { useHabitStore } from '../store/useHabitStore';
import { useHistoryStore } from '../store/useHistoryStore';
import { useTheme, type AppTheme } from '../theme';
import { groupHistoryTasks } from '../utils/history';
import { getToday } from '../utils/date';

export function HistoryScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const tasks = useHistoryStore(s => s.visibleTasks);
  const total = useHistoryStore(s => s.total);
  const filters = useHistoryStore(s => s.filters);
  const heatmap = useHistoryStore(s => s.heatmap);
  const selectedDay = useHistoryStore(s => s.selectedDay);
  const loading = useHistoryStore(s => s.loading);
  const initialized = useHistoryStore(s => s.initialized);
  const setFilters = useHistoryStore(s => s.setFilters);
  const loadMore = useHistoryStore(s => s.loadMore);
  const refreshHistory = useHistoryStore(s => s.refreshHistory);
  const copyToToday = useHistoryStore(s => s.copyToToday);
  const selectDay = useHistoryStore(s => s.selectDay);

  const habits = useHabitStore(s => s.habits);
  const loadHabits = useHabitStore(s => s.loadHabits);

  const [refreshing, setRefreshing] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);

  const today = getToday();

  const refresh = useCallback(() => {
    refreshHistory(today);
    loadHabits(today);
  }, [refreshHistory, loadHabits, today]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  React.useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        refresh();
      }
    });
    return () => sub.remove();
  }, [refresh]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    refresh();
    setRefreshing(false);
  }, [refresh]);

  const sections = useMemo(() => groupHistoryTasks(tasks), [tasks]);

  const handleCopyTask = useCallback(
    (task: Parameters<typeof copyToToday>[0]) => {
      copyToToday(task);
      setSnackbarMessage(`Copied "${task.title}" to today`);
      // refresh home/tasks indirectly on next focus
    },
    [copyToToday],
  );

  const handleSearchChange = useCallback(
    (search: string) => setFilters({ search }),
    [setFilters],
  );
  const handleTypeChange = useCallback(
    (type: 'all' | 'daily' | 'weekly' | 'monthly' | 'yearly') => setFilters({ type }),
    [setFilters],
  );
  const handleStatusChange = useCallback(
    (status: 'all' | 'done' | 'missed') => setFilters({ status }),
    [setFilters],
  );

  return (
    <Screen title="History" subtitle="Finished periods, kept for the record" scroll={false}>
      <View style={styles.root}>
        <SectionList
          sections={sections}
          keyExtractor={item => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.colors.accent}
            />
          }
          onEndReached={() => {
            if (tasks.length < total) {
              loadMore();
            }
          }}
          onEndReachedThreshold={0.4}
          ListHeaderComponent={
            <View>
              <SectionHeader
                title="Habit history"
                subtitle="Last 12 weeks"
              />
              <Card>
                {heatmap.length === 0 ? (
                  <AppText variant="body" tone="secondary">
                    No habit history yet. Complete a habit to see it here.
                  </AppText>
                ) : (
                  <HabitHeatmap
                    days={heatmap}
                    habits={habits}
                    today={today}
                    selectedDay={selectedDay}
                    onSelectDay={selectDay}
                  />
                )}
              </Card>

              <SectionHeader
                title="Finished tasks"
                subtitle={`${total} item${total === 1 ? '' : 's'} in history`}
                style={styles.tasksHeader}
              />
              <HistoryFilterBar
                search={filters.search}
                type={filters.type}
                status={filters.status}
                onSearchChange={handleSearchChange}
                onTypeChange={handleTypeChange}
                onStatusChange={handleStatusChange}
              />
              {!initialized && loading ? (
                <Card style={styles.loadingCard}>
                  <ActivityIndicator color={theme.colors.accent} />
                  <AppText variant="body" tone="secondary" style={styles.loadingText}>
                    Loading history...
                  </AppText>
                </Card>
              ) : null}
            </View>
          }
          renderSectionHeader={({ section }) => (
            <AppText variant="labelStrong" tone="secondary" style={styles.sectionHeader}>
              {section.title}
            </AppText>
          )}
          renderItem={({ item }) => (
            <View style={styles.itemWrap}>
              <HistoryTaskRow task={item} onCopy={handleCopyTask} />
            </View>
          )}
          ListEmptyComponent={initialized && !loading ? HistoryListEmpty : undefined}
          ListFooterComponent={loading && initialized ? HistoryListFooterLoading : undefined}
        />

        <Snackbar
          visible={snackbarMessage !== null}
          message={snackbarMessage ?? ''}
          onDismiss={() => setSnackbarMessage(null)}
        />
      </View>
    </Screen>
  );
}

function createStyles(_theme: AppTheme) {
  return StyleSheet.create({
    root: {
      flex: 1,
    },
    content: {
      paddingBottom: 32,
    },
    tasksHeader: {
      marginTop: 24,
    },
    sectionHeader: {
      paddingVertical: 8,
    },
    itemWrap: {
      marginBottom: 8,
    },
    loadingCard: {
      minHeight: 120,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
    loadingText: {
      marginTop: 10,
    },
  });
}
