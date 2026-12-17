import { executeSync, queryAll, queryOne } from '../db/database';
import type { Task, TaskRow } from '../types/domain';
import {
  calculatePercent,
  getPeriodRange,
  getToday,
  type TaskPeriod,
} from '../utils/date';
import { createId, nowIso } from '../utils/id';

function mapTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    type: row.type,
    startDate: row.start_date,
    endDate: row.end_date,
    doneAt: row.done_at,
    createdAt: row.created_at,
  };
}

export interface CreateTaskInput {
  title: string;
  type: TaskPeriod;
  /** Defaults to today. Useful for tests and deterministic creation. */
  today?: string;
}

export interface UpdateTaskInput {
  id: string;
  title: string;
  type: TaskPeriod;
  /** Defaults to today. Used when the period changes to recompute the range. */
  today?: string;
}

export function getAllTasks(): Task[] {
  const rows = queryAll<TaskRow>(
    `SELECT id, title, type, start_date, end_date, done_at, created_at
     FROM tasks
     ORDER BY created_at ASC, id ASC`,
  );
  return rows.map(mapTask);
}

export function getActiveTasks(today: string = getToday()): Task[] {
  const rows = queryAll<TaskRow>(
    `SELECT id, title, type, start_date, end_date, done_at, created_at
     FROM tasks
     WHERE start_date <= ? AND end_date >= ?
     ORDER BY
       CASE type
         WHEN 'daily' THEN 1
         WHEN 'weekly' THEN 2
         WHEN 'monthly' THEN 3
         WHEN 'yearly' THEN 4
         ELSE 5
       END,
       done_at IS NOT NULL,
       created_at DESC`,
    [today, today],
  );
  return rows.map(mapTask);
}

export function getActiveTasksByType(
  type: TaskPeriod,
  today: string = getToday(),
): Task[] {
  const rows = queryAll<TaskRow>(
    `SELECT id, title, type, start_date, end_date, done_at, created_at
     FROM tasks
     WHERE type = ? AND start_date <= ? AND end_date >= ?
     ORDER BY done_at IS NOT NULL, created_at DESC`,
    [type, today, today],
  );
  return rows.map(mapTask);
}

export function getHistoryTasks(today: string = getToday()): Task[] {
  const rows = queryAll<TaskRow>(
    `SELECT id, title, type, start_date, end_date, done_at, created_at
     FROM tasks
     WHERE end_date < ?
     ORDER BY end_date DESC,
       CASE type
         WHEN 'daily' THEN 1
         WHEN 'weekly' THEN 2
         WHEN 'monthly' THEN 3
         WHEN 'yearly' THEN 4
         ELSE 5
       END,
       done_at IS NULL,
       created_at DESC`,
    [today],
  );
  return rows.map(mapTask);
}

export interface HistoryQueryInput {
  today?: string;
  type?: TaskPeriod | 'all';
  status?: 'all' | 'done' | 'missed';
  search?: string;
  limit?: number;
  offset?: number;
}

function buildHistoryWhere(input: HistoryQueryInput): { where: string; params: any[] } {
  const today = input.today ?? getToday();
  const clauses = ['end_date < ?'];
  const params: any[] = [today];

  if (input.type && input.type !== 'all') {
    clauses.push('type = ?');
    params.push(input.type);
  }
  if (input.status === 'done') {
    clauses.push('done_at IS NOT NULL');
  } else if (input.status === 'missed') {
    clauses.push('done_at IS NULL');
  }
  const search = input.search?.trim();
  if (search) {
    clauses.push('LOWER(title) LIKE ?');
    params.push(`%${search.toLowerCase()}%`);
  }

  return { where: clauses.join(' AND '), params };
}

/** History list with optional filters. Never includes active tasks. */
export function queryHistoryTasks(input: HistoryQueryInput = {}): Task[] {
  const { where, params } = buildHistoryWhere(input);
  const limit = Math.max(1, Math.min(200, input.limit ?? 30));
  const offset = Math.max(0, input.offset ?? 0);
  const rows = queryAll<TaskRow>(
    `SELECT id, title, type, start_date, end_date, done_at, created_at
     FROM tasks
     WHERE ${where}
     ORDER BY end_date DESC,
       CASE type
         WHEN 'daily' THEN 1
         WHEN 'weekly' THEN 2
         WHEN 'monthly' THEN 3
         WHEN 'yearly' THEN 4
         ELSE 5
       END,
       done_at IS NULL,
       created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  return rows.map(mapTask);
}

export function countHistoryTasks(input: HistoryQueryInput = {}): number {
  const { where, params } = buildHistoryWhere(input);
  const row = queryOne<{ total: number }>(
    `SELECT COUNT(*) AS total FROM tasks WHERE ${where}`,
    params,
  );
  return Number(row?.total ?? 0);
}

export function getTaskById(id: string): Task | undefined {
  const row = queryOne<TaskRow>(
    `SELECT id, title, type, start_date, end_date, done_at, created_at
     FROM tasks
     WHERE id = ?
     LIMIT 1`,
    [id],
  );
  return row ? mapTask(row) : undefined;
}

export function createTask(input: CreateTaskInput): Task {
  const title = input.title.trim();
  if (!title) {
    throw new Error('Task title cannot be empty.');
  }

  const today = input.today ?? getToday();
  const range = getPeriodRange(input.type, today);
  const task: Task = {
    id: createId('task'),
    title,
    type: input.type,
    startDate: range.startDate,
    endDate: range.endDate,
    doneAt: null,
    createdAt: nowIso(),
  };

  executeSync(
    `INSERT INTO tasks (id, title, type, start_date, end_date, done_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      task.id,
      task.title,
      task.type,
      task.startDate,
      task.endDate,
      task.doneAt,
      task.createdAt,
    ],
  );

  return task;
}

export function updateTask(input: UpdateTaskInput): Task | undefined {
  const existing = getTaskById(input.id);
  if (!existing) {
    return undefined;
  }

  const title = input.title.trim();
  if (!title) {
    throw new Error('Task title cannot be empty.');
  }

  const today = input.today ?? getToday();
  const nextRange =
    existing.type === input.type ? { startDate: existing.startDate, endDate: existing.endDate } : getPeriodRange(input.type, today);

  // If period changed, keep completion state only when the task is still within the same range type.
  // Recomputing the range means it's a new period instance, so reset done_at.
  const nextDoneAt = existing.type === input.type ? existing.doneAt : null;

  executeSync(
    `UPDATE tasks
     SET title = ?, type = ?, start_date = ?, end_date = ?, done_at = ?
     WHERE id = ?`,
    [title, input.type, nextRange.startDate, nextRange.endDate, nextDoneAt, input.id],
  );

  return getTaskById(input.id);
}

export function setTaskDone(id: string, done: boolean, completedAt?: string): Task | undefined {
  const doneAt = done ? (completedAt ?? nowIso()) : null;
  executeSync('UPDATE tasks SET done_at = ? WHERE id = ?', [doneAt, id]);
  return getTaskById(id);
}

export function toggleTaskDone(id: string, completedAt?: string): Task | undefined {
  const existing = getTaskById(id);
  if (!existing) {
    return undefined;
  }
  return setTaskDone(id, existing.doneAt === null, completedAt);
}

export function deleteTask(id: string): void {
  executeSync('DELETE FROM tasks WHERE id = ?', [id]);
}

/** Restores a previously deleted task (used by undo). */
export function restoreTask(task: Task): void {
  executeSync(
    `INSERT OR REPLACE INTO tasks (id, title, type, start_date, end_date, done_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [task.id, task.title, task.type, task.startDate, task.endDate, task.doneAt, task.createdAt],
  );
}

export interface TaskCompletionSummary {
  total: number;
  done: number;
  missed: number;
  percent: number;
}

export function getTaskCompletionSummaryForRange(
  period: TaskPeriod,
  startDate: string,
  endDate: string,
): TaskCompletionSummary {
  const row = queryOne<{ total: number; done: number }>(
    `SELECT
       COUNT(*) AS total,
       SUM(CASE WHEN done_at IS NOT NULL THEN 1 ELSE 0 END) AS done
     FROM tasks
     WHERE type = ? AND start_date = ? AND end_date = ?`,
    [period, startDate, endDate],
  );

  const total = Number(row?.total ?? 0);
  const done = Number(row?.done ?? 0);
  const missed = Math.max(0, total - done);
  const percent = calculatePercent(done, total);

  return { total, done, missed, percent };
}

export function getTasksForRange(
  period: TaskPeriod,
  startDate: string,
  endDate: string,
): Task[] {
  const rows = queryAll<TaskRow>(
    `SELECT id, title, type, start_date, end_date, done_at, created_at
     FROM tasks
     WHERE type = ? AND start_date = ? AND end_date = ?
     ORDER BY done_at IS NOT NULL, created_at DESC`,
    [period, startDate, endDate],
  );
  return rows.map(mapTask);
}

export function countActiveTasks(today: string = getToday()): { total: number; done: number } {
  const row = queryOne<{ total: number; done: number }>(
    `SELECT
       COUNT(*) AS total,
       SUM(CASE WHEN done_at IS NOT NULL THEN 1 ELSE 0 END) AS done
     FROM tasks
     WHERE start_date <= ? AND end_date >= ?`,
    [today, today],
  );
  return {
    total: Number(row?.total ?? 0),
    done: Number(row?.done ?? 0),
  };
}
