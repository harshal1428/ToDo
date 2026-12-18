import type { Habit, HabitLog, Task } from '../types/domain';

export type WidgetItemKind = 'habit' | 'task';

export interface WidgetItem {
  key: string;
  kind: WidgetItemKind;
  id: string;
  title: string;
  done: boolean;
}

export interface WidgetSummaryInput {
  tasks: Task[];
  habits: Habit[];
  habitLogs: HabitLog[];
  today: string;
  /** Number of rows the current widget size can display. */
  maxItems: number;
}

export interface WidgetSummary {
  todayDone: number;
  todayTotal: number;
  weekDone: number;
  weekTotal: number;
  monthDone: number;
  monthTotal: number;
  items: WidgetItem[];
  hiddenCount: number;
  empty: boolean;
}

function isActiveOn(task: Task, today: string): boolean {
  return task.startDate <= today && today <= task.endDate;
}

function countDone(tasks: Task[]): number {
  return tasks.filter(task => task.doneAt !== null).length;
}

/**
 * Pure contract for the native widget summary. The Kotlin widget mirrors these
 * rules; Jest locks down ordering, counts, keys and overflow behaviour.
 */
export function buildWidgetSummary({
  tasks,
  habits,
  habitLogs,
  today,
  maxItems,
}: WidgetSummaryInput): WidgetSummary {
  const activeHabits = habits.filter(habit => habit.active);
  const activeTasks = tasks.filter(task => isActiveOn(task, today));

  const dailyTasks = activeTasks.filter(task => task.type === 'daily');
  const weeklyTasks = activeTasks.filter(task => task.type === 'weekly');
  const monthlyTasks = activeTasks.filter(task => task.type === 'monthly');

  const loggedHabits = new Set(
    habitLogs.filter(log => log.date === today).map(log => log.habitId),
  );

  const items: WidgetItem[] = [
    ...activeHabits.map(habit => ({
      key: `habit:${habit.id}`,
      kind: 'habit' as const,
      id: habit.id,
      title: habit.title,
      done: loggedHabits.has(habit.id),
    })),
    ...dailyTasks.map(task => ({
      key: `task:${task.id}`,
      kind: 'task' as const,
      id: task.id,
      title: task.title,
      done: task.doneAt !== null,
    })),
  ];

  return {
    todayDone:
      items.filter(item => item.done).length,
    todayTotal: items.length,
    weekDone: countDone(weeklyTasks),
    weekTotal: weeklyTasks.length,
    monthDone: countDone(monthlyTasks),
    monthTotal: monthlyTasks.length,
    items,
    hiddenCount: Math.max(0, items.length - Math.max(0, maxItems)),
    empty: items.length === 0,
  };
}

export function formatWidgetSummaryLine(summary: WidgetSummary): string {
  return `Today ${summary.todayDone}/${summary.todayTotal}  ·  Week ${summary.weekDone}/${summary.weekTotal}  ·  Month ${summary.monthDone}/${summary.monthTotal}`;
}

export function truncateWidgetTitle(title: string, maxLength: number): string {
  if (maxLength <= 1 || title.length <= maxLength) {
    return title;
  }
  return `${title.slice(0, maxLength - 1).trimEnd()}…`;
}
