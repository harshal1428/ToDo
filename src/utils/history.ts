import type { Task, TaskPeriod } from '../types/domain';
import {
  addDays,
  compareDateStrings,
  getStartOfWeek,
  parseLocalDate,
} from './date';

export type TaskStatus = 'done' | 'missed';

export interface HistoryFilters {
  type: TaskPeriod | 'all';
  status: TaskStatus | 'all';
  search: string;
}

export interface HistoryGroup {
  key: string;
  title: string;
  /** SectionList requires `data`, not `items`, for each section. */
  data: Task[];
}

export type HeatmapStatus = 'full' | 'partial' | 'missed' | 'none';

export interface HabitHeatmapDay {
  date: string;
  status: HeatmapStatus;
  completedHabitIds: string[];
  activeHabitCount: number;
}

export const DEFAULT_HISTORY_FILTERS: HistoryFilters = {
  type: 'all',
  status: 'all',
  search: '',
};

export function filterHistoryTasks(tasks: Task[], filters: HistoryFilters): Task[] {
  const search = filters.search.trim().toLowerCase();
  return tasks.filter(task => {
    if (filters.type !== 'all' && task.type !== filters.type) {
      return false;
    }
    const done = task.doneAt !== null;
    if (filters.status === 'done' && !done) {
      return false;
    }
    if (filters.status === 'missed' && done) {
      return false;
    }
    if (search && !task.title.toLowerCase().includes(search)) {
      return false;
    }
    return true;
  });
}

function monthShortFromDate(date: Date): string {
  return date.toLocaleDateString(undefined, { month: 'short' });
}

function dayMonthYear(date: string): string {
  return parseLocalDate(date).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function shortDay(date: string): string {
  const d = parseLocalDate(date);
  const weekday = d.toLocaleDateString(undefined, { weekday: 'short' });
  const month = d.toLocaleDateString(undefined, { month: 'short' });
  return `${weekday} ${d.getDate()} ${month} ${d.getFullYear()}`;
}

export function historyGroupTitle(task: Task): string {
  switch (task.type) {
    case 'daily':
      return shortDay(task.endDate);
    case 'weekly': {
      const start = task.startDate;
      const end = task.endDate;
      const startDate = parseLocalDate(start);
      const endDate = parseLocalDate(end);
      if (
        startDate.getMonth() === endDate.getMonth() &&
        startDate.getFullYear() === endDate.getFullYear()
      ) {
        return `Week ${startDate.getDate()}-${endDate.getDate()} ${monthShortFromDate(endDate)}`;
      }
      if (startDate.getFullYear() === endDate.getFullYear()) {
        return `Week ${dayMonthYear(start)} - ${dayMonthYear(end)}`;
      }
      return `Week ${dayMonthYear(start)} - ${dayMonthYear(end)}`;
    }
    case 'monthly':
      return parseLocalDate(task.startDate).toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
      });
    case 'yearly':
      return String(parseLocalDate(task.startDate).getFullYear());
  }
}

/**
 * Groups history tasks by their period. Input should already be newest-first;
 * groups preserve that order.
 */
export function groupHistoryTasks(tasks: Task[]): HistoryGroup[] {
  const groups: HistoryGroup[] = [];
  const byKey = new Map<string, HistoryGroup>();

  for (const task of tasks) {
    const title = historyGroupTitle(task);
    let group = byKey.get(title);
    if (!group) {
      group = { key: title, title, data: [] };
      byKey.set(title, group);
      groups.push(group);
    }
    group.data.push(task);
  }

  return groups;
}

/**
 * Builds a 12-week heatmap (Monday-first) ending with the week containing today.
 * Future days are `none`; past days are classified against the ACTIVE habits.
 */
export function buildHabitHeatmap(
  today: string,
  activeHabitIds: string[],
  logs: Array<{ habitId: string; date: string }>,
  weekCount = 12,
): HabitHeatmapDay[] {
  const activeSet = new Set(activeHabitIds);
  const completionByDate = new Map<string, Set<string>>();
  for (const log of logs) {
    if (!activeSet.has(log.habitId)) {
      continue;
    }
    let set = completionByDate.get(log.date);
    if (!set) {
      set = new Set<string>();
      completionByDate.set(log.date, set);
    }
    set.add(log.habitId);
  }

  const firstMonday = addDays(getStartOfWeek(today), -(weekCount - 1) * 7);
  const days: HabitHeatmapDay[] = [];
  const activeCount = activeHabitIds.length;

  for (let i = 0; i < weekCount * 7; i += 1) {
    const date = addDays(firstMonday, i);
    const done = completionByDate.get(date) ?? new Set<string>();
    const doneCount = done.size;

    let status: HeatmapStatus;
    if (compareDateStrings(date, today) > 0) {
      status = 'none';
    } else if (activeCount === 0) {
      status = 'none';
    } else if (doneCount >= activeCount) {
      status = 'full';
    } else if (doneCount > 0) {
      status = 'partial';
    } else {
      status = 'missed';
    }

    days.push({
      date,
      status,
      completedHabitIds: Array.from(done),
      activeHabitCount: activeCount,
    });
  }

  return days;
}

/** Last N history items, newest first (defensive for unsorted input). */
export function newestFirst(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const endCompare = compareDateStrings(b.endDate, a.endDate);
    if (endCompare !== 0) {
      return endCompare;
    }
    const doneA = a.doneAt ? 1 : 0;
    const doneB = b.doneAt ? 1 : 0;
    if (doneA !== doneB) {
      return doneB - doneA;
    }
    return compareDateStrings(b.createdAt, a.createdAt);
  });
}
