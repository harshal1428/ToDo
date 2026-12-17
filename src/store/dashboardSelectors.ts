import type { Task, TaskPeriod } from '../types/domain';
import { calculatePeriodProgress, calculateTodayProgress, type ProgressSummary } from '../utils/progress';

export function selectTodayProgress(
  dailyTasks: Task[],
  habitIds: string[],
  completions: Record<string, boolean>,
): ProgressSummary {
  const dailyTasksDone = dailyTasks.filter(task => task.doneAt !== null).length;
  const habitsDone = habitIds.filter(id => Boolean(completions[id])).length;
  return calculateTodayProgress({
    dailyTasksDone,
    dailyTasksTotal: dailyTasks.length,
    habitsDone,
    habitsTotal: habitIds.length,
  });
}

export function selectPeriodProgress(tasks: Task[]): ProgressSummary {
  const done = tasks.filter(task => task.doneAt !== null).length;
  return calculatePeriodProgress(done, tasks.length);
}

export function selectPeriodLabel(period: TaskPeriod): string {
  switch (period) {
    case 'daily':
      return 'Today';
    case 'weekly':
      return 'This week';
    case 'monthly':
      return 'This month';
    case 'yearly':
      return 'This year';
  }
}
