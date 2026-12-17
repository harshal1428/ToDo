import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { HabitFormSheet } from '../components/HabitFormSheet';
import { HabitItem } from '../components/HabitItem';
import { Icon } from '../components/Icon';
import { ProgressRing } from '../components/ProgressRing';
import { ProgressStatCard } from '../components/ProgressStatCard';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { TaskFormSheet } from '../components/TaskFormSheet';
import { TaskItem } from '../components/TaskItem';
import { selectPeriodProgress, selectTodayProgress } from '../store/dashboardSelectors';
import { useHabitStore } from '../store/useHabitStore';
import { useTaskStore } from '../store/useTaskStore';
import { useTheme, type AppTheme } from '../theme';
import type { Task, TaskPeriod } from '../types/domain';
import { getToday } from '../utils/date';
import { formatLongDate, getGreeting } from '../utils/greeting';

export function HomeScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const navigation = useNavigation<any>();

  const tasksByPeriod = useTaskStore(s => s.tasksByPeriod);
  const tasksLoading = useTaskStore(s => s.loading);
  const tasksInitialized = useTaskStore(s => s.initialized);
  const loadTasks = useTaskStore(s => s.loadTasks);
  const toggleTask = useTaskStore(s => s.toggleTask);
  const deleteTask = useTaskStore(s => s.deleteTask);
  const addTask = useTaskStore(s => s.addTask);
  const updateTask = useTaskStore(s => s.updateTask);

  const habits = useHabitStore(s => s.habits);
  const completions = useHabitStore(s => s.completions);
  const streak = useHabitStore(s => s.streak);
  const habitsLoading = useHabitStore(s => s.loading);
  const habitsInitialized = useHabitStore(s => s.initialized);
  const loadHabits = useHabitStore(s => s.loadHabits);
  const toggleHabit = useHabitStore(s => s.toggleHabit);
  const archiveHabit = useHabitStore(s => s.archiveHabit);
  const renameHabit = useHabitStore(s => s.renameHabit);

  const [refreshing, setRefreshing] = useState(false);
  const [taskSheetOpen, setTaskSheetOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [habitSheetOpen, setHabitSheetOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<{ id: string; title: string } | null>(null);

  const today = getToday();
  const greeting = getGreeting();
  const longDate = formatLongDate(today);

  const dailyTasks = tasksByPeriod.daily;
  const todayProgress = useMemo(
    () => selectTodayProgress(dailyTasks, habits.map(h => h.id), completions),
    [dailyTasks, habits, completions],
  );
  const weekProgress = useMemo(() => selectPeriodProgress(tasksByPeriod.weekly), [tasksByPeriod.weekly]);
  const monthProgress = useMemo(() => selectPeriodProgress(tasksByPeriod.monthly), [tasksByPeriod.monthly]);
  const yearProgress = useMemo(() => selectPeriodProgress(tasksByPeriod.yearly), [tasksByPeriod.yearly]);

  const refresh = useCallback(() => {
    loadTasks();
    loadHabits();
  }, [loadTasks, loadHabits]);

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

  const openAddTask = () => {
    setEditingTask(null);
    setTaskSheetOpen(true);
  };

  const openEditTask = (task: Task) => {
    setEditingTask(task);
    setTaskSheetOpen(true);
  };

  const handleTaskSubmit = ({ title, period }: { title: string; period: TaskPeriod }) => {
    if (editingTask) {
      updateTask(editingTask.id, title, period);
    } else {
      addTask(title, period);
    }
    setTaskSheetOpen(false);
    setEditingTask(null);
    refresh();
  };

  const handleHabitSubmit = (title: string) => {
    if (editingHabit) {
      renameHabit(editingHabit.id, title);
    }
    setHabitSheetOpen(false);
    setEditingHabit(null);
  };

  const isLoading = (!tasksInitialized && tasksLoading) || (!habitsInitialized && habitsLoading);
  const nothingToday = dailyTasks.length === 0 && habits.length === 0;

  return (
    <Screen title="Home" scroll={false}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.accent}
          />
        }
      >
        <Animated.View entering={FadeInDown.duration(350)} style={styles.headerBlock}>
          <AppText variant="caption" tone="secondary">
            {longDate}
          </AppText>
          <AppText variant="h1" style={styles.greeting}>
            {greeting}
          </AppText>
          <AppText variant="body" tone="secondary">
            Here is your progress for today.
          </AppText>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(60).duration(350)}>
          <Card style={styles.heroCard}>
            <View style={styles.heroTop}>
              <View style={styles.heroText}>
                <AppText variant="overline" tone="secondary">
                  TODAY
                </AppText>
                <AppText variant="h2" style={styles.heroTitle}>
                  Daily progress
                </AppText>
                <AppText variant="body" tone="secondary">
                  Tasks and habits combined.
                </AppText>
              </View>
              <View style={styles.streakBadge}>
                <Icon name="flame" size={16} color={theme.colors.warning} />
                <AppText variant="caption" style={{ color: theme.colors.text }}>
                  {streak} day{streak === 1 ? '' : 's'} streak
                </AppText>
              </View>
            </View>
            <View style={styles.ringWrap}>
              <ProgressRing percent={todayProgress.percent} label={todayProgress.label} />
            </View>
          </Card>
        </Animated.View>

        <SectionHeader title="Progress" subtitle="Tap a card to see goals" style={styles.section} />
        <View style={styles.statsRow}>
          <ProgressStatCard
            title="This week"
            summary={weekProgress}
            onPress={() => navigation.navigate('Goals')}
          />
          <ProgressStatCard
            title="This month"
            summary={monthProgress}
            onPress={() => navigation.navigate('Goals')}
          />
          <ProgressStatCard
            title="This year"
            summary={yearProgress}
            onPress={() => navigation.navigate('Goals')}
          />
        </View>

        {isLoading ? (
          <Card style={styles.loadingCard}>
            <ActivityIndicator color={theme.colors.accent} />
            <AppText variant="body" tone="secondary" style={styles.loadingText}>
              Loading today...
            </AppText>
          </Card>
        ) : nothingToday ? (
          <View style={styles.section}>
            <EmptyState
              icon="sunny-outline"
              title="Nothing for today"
              message="Add a daily task or create a habit to start building momentum."
              actionLabel="Add a task"
              onAction={openAddTask}
            />
          </View>
        ) : (
          <>
            <SectionHeader
              title="Today's habits"
              subtitle="Check off what you've done today"
              style={styles.section}
            />
            {habits.length === 0 ? (
              <Card>
                <AppText variant="body" tone="secondary">
                  No habits yet. Add one from the Tasks tab.
                </AppText>
              </Card>
            ) : (
              <View style={styles.list}>
                {habits.map(habit => (
                  <HabitItem
                    key={habit.id}
                    habit={habit}
                    completed={Boolean(completions[habit.id])}
                    onToggle={toggleHabit}
                    onEdit={h => {
                      setEditingHabit({ id: h.id, title: h.title });
                      setHabitSheetOpen(true);
                    }}
                    onArchive={archiveHabit}
                  />
                ))}
              </View>
            )}

            <SectionHeader
              title="Today's tasks"
              subtitle="Your daily tasks for today"
              style={styles.section}
              actionLabel="Add"
              onAction={openAddTask}
            />
            {dailyTasks.length === 0 ? (
              <Card>
                <AppText variant="body" tone="secondary">
                  No daily tasks for today.
                </AppText>
                <Pressable onPress={openAddTask} style={styles.inlineAction}>
                  <AppText variant="bodyStrong" style={{ color: theme.colors.accent }}>
                    Add a daily task
                  </AppText>
                </Pressable>
              </Card>
            ) : (
              <View style={styles.list}>
                {dailyTasks.map(task => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onToggle={toggleTask}
                    onPress={openEditTask}
                    onDelete={deleteTask}
                  />
                ))}
              </View>
            )}
          </>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>

      <TaskFormSheet
        visible={taskSheetOpen}
        mode={editingTask ? 'edit' : 'add'}
        initialTitle={editingTask?.title ?? ''}
        initialPeriod={editingTask?.type ?? 'daily'}
        onClose={() => {
          setTaskSheetOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleTaskSubmit}
      />

      <HabitFormSheet
        visible={habitSheetOpen}
        mode="edit"
        initialTitle={editingHabit?.title ?? ''}
        onClose={() => {
          setHabitSheetOpen(false);
          setEditingHabit(null);
        }}
        onSubmit={handleHabitSubmit}
      />
    </Screen>
  );
}

function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    content: {
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 24,
    },
    headerBlock: {
      marginBottom: 18,
    },
    greeting: {
      marginTop: 4,
      marginBottom: 4,
    },
    heroCard: {
      padding: 20,
    },
    heroTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 12,
    },
    heroText: {
      flex: 1,
    },
    heroTitle: {
      marginTop: 4,
      marginBottom: 4,
    },
    streakBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 999,
      backgroundColor: theme.colors.warningSoft,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.warning,
    },
    ringWrap: {
      alignItems: 'center',
      marginTop: 18,
      marginBottom: 4,
    },
    section: {
      marginTop: 24,
    },
    statsRow: {
      flexDirection: 'row',
      gap: 10,
    },
    list: {
      gap: 10,
    },
    loadingCard: {
      minHeight: 120,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 24,
    },
    loadingText: {
      marginTop: 10,
    },
    inlineAction: {
      marginTop: 10,
      alignSelf: 'flex-start',
    },
    bottomSpacer: {
      height: 40,
    },
  });
}
