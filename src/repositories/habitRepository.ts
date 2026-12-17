import { executeSync, queryAll, queryOne, runInTransaction } from '../db/database';
import type { Habit, HabitLog, HabitRow, HabitLogRow } from '../types/domain';
import {
  addDays,
  compareDateStrings,
  getEndOfMonth,
  getEndOfWeek,
  getStartOfMonth,
  getStartOfWeek,
  getToday,
} from '../utils/date';
import { createId, nowIso } from '../utils/id';

function mapHabit(row: HabitRow): Habit {
  return {
    id: row.id,
    title: row.title,
    active: Number(row.active) === 1,
    createdAt: row.created_at,
  };
}

export function getActiveHabits(): Habit[] {
  const rows = queryAll<HabitRow>(
    `SELECT id, title, active, created_at
     FROM habits
     WHERE active = 1
     ORDER BY created_at ASC`,
  );
  return rows.map(mapHabit);
}

export function getAllHabits(): Habit[] {
  const rows = queryAll<HabitRow>(
    `SELECT id, title, active, created_at
     FROM habits
     ORDER BY active DESC, created_at ASC`,
  );
  return rows.map(mapHabit);
}

export function getHabitById(id: string): Habit | undefined {
  const row = queryOne<HabitRow>(
    `SELECT id, title, active, created_at FROM habits WHERE id = ? LIMIT 1`,
    [id],
  );
  return row ? mapHabit(row) : undefined;
}

export function createHabit(title: string): Habit {
  const trimmed = title.trim();
  if (!trimmed) {
    throw new Error('Habit title cannot be empty.');
  }

  const habit: Habit = {
    id: createId('habit'),
    title: trimmed,
    active: true,
    createdAt: nowIso(),
  };

  executeSync(
    `INSERT INTO habits (id, title, active, created_at) VALUES (?, ?, 1, ?)`,
    [habit.id, habit.title, habit.createdAt],
  );

  return habit;
}

export function renameHabit(id: string, title: string): Habit | undefined {
  const trimmed = title.trim();
  if (!trimmed) {
    throw new Error('Habit title cannot be empty.');
  }
  executeSync('UPDATE habits SET title = ? WHERE id = ?', [trimmed, id]);
  return getHabitById(id);
}

/** Soft delete: hide the habit from daily view but keep all its logs. */
export function archiveHabit(id: string): void {
  executeSync('UPDATE habits SET active = 0 WHERE id = ?', [id]);
}

export function restoreHabit(id: string): void {
  executeSync('UPDATE habits SET active = 1 WHERE id = ?', [id]);
}

export function isHabitCompletedOnDate(habitId: string, date: string): boolean {
  const row = queryOne<{ count: number }>(
    'SELECT COUNT(*) AS count FROM habit_logs WHERE habit_id = ? AND date = ?',
    [habitId, date],
  );
  return Number(row?.count ?? 0) > 0;
}

export function setHabitCompletion(
  habitId: string,
  date: string,
  completed: boolean,
): void {
  if (completed) {
    executeSync(
      'INSERT OR IGNORE INTO habit_logs (habit_id, date) VALUES (?, ?)',
      [habitId, date],
    );
  } else {
    executeSync('DELETE FROM habit_logs WHERE habit_id = ? AND date = ?', [
      habitId,
      date,
    ]);
  }
}

export function toggleHabitCompletion(habitId: string, date: string): boolean {
  const completed = isHabitCompletedOnDate(habitId, date);
  setHabitCompletion(habitId, date, !completed);
  return !completed;
}

export function getAllHabitLogs(): HabitLog[] {
  const rows = queryAll<HabitLogRow>(
    `SELECT habit_id, date
     FROM habit_logs
     ORDER BY date ASC, habit_id ASC`,
  );
  return rows.map(row => ({ habitId: row.habit_id, date: row.date }));
}

export function getHabitCompletionMap(
  date: string,
): Record<string, boolean> {
  const rows = queryAll<HabitLogRow>(
    `SELECT habit_id, date
     FROM habit_logs
     WHERE date = ?`,
    [date],
  );
  const map: Record<string, boolean> = {};
  for (const row of rows) {
    map[row.habit_id] = true;
  }
  return map;
}

export function getHabitLogsForRange(
  startDate: string,
  endDate: string,
): Array<{ habitId: string; date: string }> {
  const rows = queryAll<HabitLogRow>(
    `SELECT habit_id, date
     FROM habit_logs
     WHERE date >= ? AND date <= ?
     ORDER BY date ASC`,
    [startDate, endDate],
  );
  return rows.map(row => ({ habitId: row.habit_id, date: row.date }));
}

export function getHabitIdsCompletedOnDate(date: string): string[] {
  const rows = queryAll<{ habit_id: string }>(
    'SELECT habit_id FROM habit_logs WHERE date = ?',
    [date],
  );
  return rows.map(r => r.habit_id);
}

export interface HabitCompletionRate {
  completed: number;
  possible: number;
  percent: number;
}

export function getHabitCompletionRateForRange(
  startDate: string,
  endDate: string,
  today: string = getToday(),
): HabitCompletionRate {
  // Only count days up to today (don't penalize future days in a current period).
  const effectiveEnd = compareDateStrings(endDate, today) > 0 ? today : endDate;
  if (compareDateStrings(startDate, effectiveEnd) > 0) {
    return { completed: 0, possible: 0, percent: 0 };
  }

  const activeHabits = queryOne<{ count: number }>(
    'SELECT COUNT(*) AS count FROM habits WHERE active = 1',
  );
  const habitCount = Number(activeHabits?.count ?? 0);
  if (habitCount === 0) {
    return { completed: 0, possible: 0, percent: 0 };
  }

  // Count days in the range.
  let possibleDays = 0;
  let cursor = startDate;
  while (compareDateStrings(cursor, effectiveEnd) <= 0) {
    possibleDays += 1;
    cursor = addDays(cursor, 1);
  }

  const completedRow = queryOne<{ count: number }>(
    `SELECT COUNT(*) AS count
     FROM habit_logs hl
     INNER JOIN habits h ON h.id = hl.habit_id
     WHERE h.active = 1 AND hl.date >= ? AND hl.date <= ?`,
    [startDate, effectiveEnd],
  );

  const completed = Number(completedRow?.count ?? 0);
  const possible = habitCount * possibleDays;
  const percent = possible === 0 ? 0 : Math.round((completed / possible) * 100);

  return { completed, possible, percent };
}

export function getWeeklyHabitCompletionRate(today: string = getToday()): HabitCompletionRate {
  return getHabitCompletionRateForRange(
    getStartOfWeek(today),
    getEndOfWeek(today),
    today,
  );
}

export function getMonthlyHabitCompletionRate(today: string = getToday()): HabitCompletionRate {
  return getHabitCompletionRateForRange(
    getStartOfMonth(today),
    getEndOfMonth(today),
    today,
  );
}

/** Best streak across all habits: longest run where all habits were completed. */
export function getBestHabitStreak(): number {
  const habits = getAllHabits();
  if (habits.length === 0) {
    return 0;
  }

  const habitIds = new Set(habits.map(h => h.id));
  const rows = queryAll<{ date: string; count: number }>(
    `SELECT date, COUNT(*) AS count FROM habit_logs GROUP BY date`,
  );
  const fullDays = rows
    .filter(row => Number(row.count) === habitIds.size)
    .map(row => row.date)
    .filter(date => {
      const ids = getHabitIdsCompletedOnDate(date);
      return ids.length === habitIds.size && ids.every(id => habitIds.has(id));
    })
    .sort();

  let best = 0;
  let current = 0;
  let previous: string | null = null;
  for (const date of fullDays) {
    current = previous && addDays(previous, 1) === date ? current + 1 : 1;
    best = Math.max(best, current);
    previous = date;
  }
  return best;
}

/** Current streak for a single habit: consecutive days ending at today
 * (or yesterday if today isn't logged yet) where the habit was completed.
 */
export function getHabitStreak(habitId: string, today: string = getToday()): number {
  const todayDone = isHabitCompletedOnDate(habitId, today);
  let cursor = todayDone ? today : addDays(today, -1);
  let streak = 0;

  // Safety cap prevents an infinite loop on bad input.
  for (let i = 0; i < 3660; i += 1) {
    if (!isHabitCompletedOnDate(habitId, cursor)) {
      break;
    }
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return streak;
}

/**
 * Overall streak: consecutive days ending at today (or yesterday) where every
 * active habit was completed. Returns 0 when there are no active habits.
 */
export function getOverallHabitStreak(today: string = getToday()): number {
  const habits = getActiveHabits();
  if (habits.length === 0) {
    return 0;
  }

  const habitIds = habits.map(h => h.id);
  const placeholders = habitIds.map(() => '?').join(', ');
  const rows = queryAll<{ date: string; count: number }>(
    `SELECT date, COUNT(*) AS count
     FROM habit_logs
     WHERE habit_id IN (${placeholders})
     GROUP BY date`,
    habitIds,
  );

  const fullDays = new Set<string>();
  for (const row of rows) {
    if (Number(row.count) === habitIds.length) {
      fullDays.add(row.date);
    }
  }

  let cursor = fullDays.has(today) ? today : addDays(today, -1);
  let streak = 0;

  for (let i = 0; i < 3660; i += 1) {
    if (!fullDays.has(cursor)) {
      break;
    }
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return streak;
}

export function deleteHabitLogsForHabit(habitId: string): void {
  executeSync('DELETE FROM habit_logs WHERE habit_id = ?', [habitId]);
}

/** Hard-delete a habit and its logs (not used by normal UI; soft delete is preferred). */
export function deleteHabitPermanently(id: string): void {
  runInTransaction(() => {
    executeSync('DELETE FROM habit_logs WHERE habit_id = ?', [id]);
    executeSync('DELETE FROM habits WHERE id = ?', [id]);
  });
}
