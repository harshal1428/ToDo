import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { FloatingActionButton } from '../components/FloatingActionButton';
import { HabitFormSheet } from '../components/HabitFormSheet';
import { HabitItem } from '../components/HabitItem';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { SegmentedControl } from '../components/SegmentedControl';
import { Snackbar } from '../components/Snackbar';
import { TaskFormSheet } from '../components/TaskFormSheet';
import { TaskItem } from '../components/TaskItem';
import { useHabitStore } from '../store/useHabitStore';
import { useTaskStore } from '../store/useTaskStore';
import { useTheme, type AppTheme } from '../theme';
import type { Habit, Task, TaskPeriod } from '../types/domain';

const PERIOD_OPTIONS: Array<{ label: string; value: TaskPeriod }> = [
  { label: 'Daily', value: 'daily' },
  { label: 'Weekly', value: 'weekly' },
  { label: 'Monthly', value: 'monthly' },
  { label: 'Yearly', value: 'yearly' },
];

export function TasksScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const selectedPeriod = useTaskStore(s => s.selectedPeriod);
  const tasksByPeriod = useTaskStore(s => s.tasksByPeriod);
  const tasksLoading = useTaskStore(s => s.loading);
  const tasksInitialized = useTaskStore(s => s.initialized);
  const lastDeleted = useTaskStore(s => s.lastDeleted);
  const loadTasks = useTaskStore(s => s.loadTasks);
  const setSelectedPeriod = useTaskStore(s => s.setSelectedPeriod);
  const addTask = useTaskStore(s => s.addTask);
  const updateTask = useTaskStore(s => s.updateTask);
  const toggleTask = useTaskStore(s => s.toggleTask);
  const deleteTask = useTaskStore(s => s.deleteTask);
  const undoDelete = useTaskStore(s => s.undoDelete);
  const clearLastDeleted = useTaskStore(s => s.clearLastDeleted);

  const habits = useHabitStore(s => s.habits);
  const completions = useHabitStore(s => s.completions);
  const habitsLoading = useHabitStore(s => s.loading);
  const habitsInitialized = useHabitStore(s => s.initialized);
  const lastArchivedHabit = useHabitStore(s => s.lastArchived);
  const loadHabits = useHabitStore(s => s.loadHabits);
  const addHabit = useHabitStore(s => s.addHabit);
  const renameHabit = useHabitStore(s => s.renameHabit);
  const archiveHabit = useHabitStore(s => s.archiveHabit);
  const undoArchiveHabit = useHabitStore(s => s.undoArchive);
  const clearLastArchived = useHabitStore(s => s.clearLastArchived);
  const toggleHabit = useHabitStore(s => s.toggleHabit);

  const [taskSheetOpen, setTaskSheetOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [habitSheetOpen, setHabitSheetOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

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

  const tasks = tasksByPeriod[selectedPeriod];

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
      setSelectedPeriod(period);
    }
    setTaskSheetOpen(false);
    setEditingTask(null);
  };

  const openAddHabit = () => {
    setEditingHabit(null);
    setHabitSheetOpen(true);
  };

  const openEditHabit = (habit: Habit) => {
    setEditingHabit(habit);
    setHabitSheetOpen(true);
  };

  const handleHabitSubmit = (title: string) => {
    if (editingHabit) {
      renameHabit(editingHabit.id, title);
    } else {
      addHabit(title);
    }
    setHabitSheetOpen(false);
    setEditingHabit(null);
  };

  const snackbar =
    lastDeleted != null
      ? {
          visible: true,
          message: `Task deleted: "${lastDeleted.title}"`,
          actionLabel: 'Undo',
          onAction: undoDelete,
          onDismiss: clearLastDeleted,
        }
      : lastArchivedHabit != null
        ? {
            visible: true,
            message: `Habit removed: "${lastArchivedHabit.title}"`,
            actionLabel: 'Undo',
            onAction: undoArchiveHabit,
            onDismiss: clearLastArchived,
          }
        : {
            visible: false,
            message: '',
            actionLabel: undefined,
            onAction: undefined,
            onDismiss: undefined,
          };

  const showInitialLoading = (!tasksInitialized && tasksLoading) || (!habitsInitialized && habitsLoading);

  return (
    <Screen title="Tasks" subtitle="Plan by period and keep daily habits" scroll={false}>
      <View style={styles.root}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <SectionHeader
            title="Tasks"
            subtitle="Active tasks for the selected period"
          />
          <SegmentedControl options={PERIOD_OPTIONS} value={selectedPeriod} onChange={setSelectedPeriod} />

          <View style={styles.listBlock}>
            {showInitialLoading ? (
              <Card style={styles.loadingCard}>
                <ActivityIndicator color={theme.colors.accent} />
                <AppText variant="body" tone="secondary" style={styles.loadingText}>
                  Loading your tasks...
                </AppText>
              </Card>
            ) : tasks.length === 0 ? (
              <EmptyState
                compact
                icon="checkmark-done-outline"
                title={`No ${selectedPeriod} tasks`}
                message={`Add a ${selectedPeriod} task and it will stay here until the end of this ${periodLabel(selectedPeriod)}.`}
                actionLabel="Add task"
                onAction={openAddTask}
              />
            ) : (
              <View style={styles.list}>
                {tasks.map(task => (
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
          </View>

          <SectionHeader
            title="Daily habits"
            subtitle="Fresh every day. Past logs stay when you remove a habit."
            style={styles.habitsHeader}
            actionLabel="Add habit"
            onAction={openAddHabit}
          />

          {habits.length === 0 ? (
            <EmptyState
              compact
              icon="repeat-outline"
              title="No habits yet"
              message="Create a habit once. It will show up here every day."
              actionLabel="Add habit"
              onAction={openAddHabit}
            />
          ) : (
            <View style={styles.list}>
              {habits.map(habit => (
                <HabitItem
                  key={habit.id}
                  habit={habit}
                  completed={Boolean(completions[habit.id])}
                  onToggle={toggleHabit}
                  onEdit={openEditHabit}
                  onArchive={archiveHabit}
                />
              ))}
            </View>
          )}

          <View style={styles.bottomSpacer} />
        </ScrollView>

        <FloatingActionButton onPress={openAddTask} accessibilityLabel="Add task" />

        <Snackbar
          visible={snackbar.visible}
          message={snackbar.message}
          actionLabel={snackbar.actionLabel}
          onAction={snackbar.onAction}
          onDismiss={snackbar.onDismiss}
        />

        <TaskFormSheet
          visible={taskSheetOpen}
          mode={editingTask ? 'edit' : 'add'}
          initialTitle={editingTask?.title ?? ''}
          initialPeriod={editingTask?.type ?? selectedPeriod}
          onClose={() => {
            setTaskSheetOpen(false);
            setEditingTask(null);
          }}
          onSubmit={handleTaskSubmit}
        />

        <HabitFormSheet
          visible={habitSheetOpen}
          mode={editingHabit ? 'edit' : 'add'}
          initialTitle={editingHabit?.title ?? ''}
          onClose={() => {
            setHabitSheetOpen(false);
            setEditingHabit(null);
          }}
          onSubmit={handleHabitSubmit}
        />
      </View>
    </Screen>
  );
}

function periodLabel(period: TaskPeriod): string {
  switch (period) {
    case 'daily':
      return 'day';
    case 'weekly':
      return 'week';
    case 'monthly':
      return 'month';
    case 'yearly':
      return 'year';
  }
}

function createStyles(_theme: AppTheme) {
  return StyleSheet.create({
    root: {
      flex: 1,
    },
    content: {
      paddingHorizontal: 20,
      paddingTop: 4,
      paddingBottom: 24,
    },
    listBlock: {
      marginTop: 16,
    },
    list: {
      gap: 10,
    },
    loadingCard: {
      minHeight: 110,
      alignItems: 'center',
      justifyContent: 'center',
    },
    loadingText: {
      marginTop: 10,
    },
    habitsHeader: {
      marginTop: 28,
    },
    bottomSpacer: {
      height: 96,
    },
  });
}
