import {
  createTask as repoCreateTask,
  restoreTask,
  setTaskDone,
} from '../repositories/taskRepository';
import {
  createHabit as repoCreateHabit,
  setHabitCompletion,
} from '../repositories/habitRepository';
import { executeSync } from '../db/database';
import type { TaskPeriod } from './date';
import { addDays, getEndOfMonth, getStartOfMonth, getStartOfWeek, getToday } from './date';

export interface SeedPlanTask {
  title: string;
  type: TaskPeriod;
  today: string;
  done: boolean;
}

export interface SeedPlanHabitLog {
  habitIndex: number;
  date: string;
}

export interface DevSeedPlan {
  tasks: SeedPlanTask[];
  habits: string[];
  habitLogs: SeedPlanHabitLog[];
}

/**
 * Builds a deterministic plan of sample data that is strictly in the past
 * relative to `today`. Pure so it can be tested without the database.
 */
export function buildDevSeedPlan(today: string): DevSeedPlan {
  const tasks: SeedPlanTask[] = [];

  // ~10 weeks of daily tasks (past days only).
  for (let i = 1; i <= 70; i += 1) {
    const day = addDays(today, -i);
    tasks.push({
      title: i % 7 === 0 ? 'Weekly review notes' : `Daily focus ${i}`,
      type: 'daily',
      today: day,
      done: i % 5 !== 0,
    });
  }

  // Weekly tasks for the 10 prior weeks.
  for (let i = 1; i <= 10; i += 1) {
    const weekDay = addDays(today, -i * 7);
    tasks.push({
      title: `Week ${i} priorities`,
      type: 'weekly',
      today: weekDay,
      done: i % 3 !== 0,
    });
  }

  // Monthly tasks for the last 3 completed months.
  for (let i = 1; i <= 3; i += 1) {
    const dayInMonth = addDays(getStartOfMonth(today), -i * 28);
    // Ensure the month is fully before the current month.
    const monthDay = getEndOfMonth(addDays(dayInMonth, -1));
    tasks.push({
      title: `Monthly reset ${i}`,
      type: 'monthly',
      today: monthDay,
      done: i % 2 === 0,
    });
  }

  // Yearly task for last year.
  tasks.push({
    title: 'Last year goals',
    type: 'yearly',
    today: addDays(getStartOfMonth(today), -365),
    done: true,
  });

  const habits = ['Morning walk', 'Read 20 minutes', 'Evening planning'];
  const habitLogs: SeedPlanHabitLog[] = [];
  for (let i = 1; i <= 70; i += 1) {
    const day = addDays(today, -i);
    // Varied completion: habit 0 often done, habit 1 sometimes, habit 2 rarely.
    if (i % 4 !== 0) habitLogs.push({ habitIndex: 0, date: day });
    if (i % 3 !== 0 && i % 7 !== 0) habitLogs.push({ habitIndex: 1, date: day });
    if (i % 5 === 0 || i % 11 === 0) habitLogs.push({ habitIndex: 2, date: day });
  }

  return { tasks, habits, habitLogs };
}

const DEV_SEED_ENABLED =
  typeof __DEV__ !== 'undefined' && __DEV__ === true;

/** Dev-only: inserts ~10 weeks of realistic past data. Inert in release builds. */
export function seedSampleData(today: string = getToday()): {
  tasks: number;
  habits: number;
  habitLogs: number;
} {
  if (!DEV_SEED_ENABLED) {
    return { tasks: 0, habits: 0, habitLogs: 0 };
  }

  const plan = buildDevSeedPlan(today);
  let taskCount = 0;
  for (const entry of plan.tasks) {
    const task = repoCreateTask({
      title: entry.title,
      type: entry.type,
      today: entry.today,
    });
    if (entry.done) {
      setTaskDone(task.id, true, `${entry.today}T20:00:00.000Z`);
    }
    taskCount += 1;
  }

  const habits = plan.habits.map(title => repoCreateHabit(title));
  for (const log of plan.habitLogs) {
    const habit = habits[log.habitIndex];
    if (habit) {
      setHabitCompletion(habit.id, log.date, true);
    }
  }

  return {
    tasks: taskCount,
    habits: habits.length,
    habitLogs: plan.habitLogs.length,
  };
}

/** Dev-only: clears app data. Settings are preserved. Inert in release builds. */
export function clearAllAppData(): void {
  if (!DEV_SEED_ENABLED) {
    return;
  }
  executeSync('DELETE FROM habit_logs;');
  executeSync('DELETE FROM habits;');
  executeSync('DELETE FROM tasks;');
}

/** Dev-only helper used by tests to seed a specific task row. */
export function devInsertPastTask(
  task: Parameters<typeof restoreTask>[0],
): void {
  if (!DEV_SEED_ENABLED) {
    return;
  }
  restoreTask(task);
}

/** Monday of a past week, used by manual/UI helpers. */
export function pastWeekStart(today: string, weeksAgo: number): string {
  return addDays(getStartOfWeek(today), -weeksAgo * 7);
}
