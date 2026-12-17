import type { BackupPayload } from '../types/backup';
import { BACKUP_SCHEMA_VERSION } from '../types/backup';
import type { Habit, HabitLog, Task, TaskPeriod } from '../types/domain';
import { compareDateStrings, isValidDateString } from './date';
import {
  GOAL_THRESHOLD_SETTING_KEY,
  MAX_GOAL_THRESHOLD,
  MIN_GOAL_THRESHOLD,
  THEME_SETTING_KEY,
  isIsoTimestamp,
  normalizeThemeMode,
} from './settings';

const TASK_PERIODS: TaskPeriod[] = ['daily', 'weekly', 'monthly', 'yearly'];

export class BackupValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupValidationError';
  }
}

function fail(message: string): never {
  throw new BackupValidationError(message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonEmptyString(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    fail(`${label} must be a non-empty string.`);
  }
  return value;
}

function parseTask(raw: unknown, index: number): Task {
  const label = `Task ${index + 1}`;
  if (!isRecord(raw)) {
    fail(`${label} is not an object.`);
  }

  const type = raw.type;
  if (!TASK_PERIODS.includes(type as TaskPeriod)) {
    fail(`${label} has an invalid period type.`);
  }

  const startDate = raw.startDate;
  const endDate = raw.endDate;
  if (!isValidDateString(String(startDate)) || !isValidDateString(String(endDate))) {
    fail(`${label} has an invalid date.`);
  }
  if (compareDateStrings(String(startDate), String(endDate)) > 0) {
    fail(`${label} ends before it starts.`);
  }

  const doneAt = raw.doneAt;
  if (doneAt !== null && !isIsoTimestamp(doneAt)) {
    fail(`${label} has an invalid completion time.`);
  }
  if (!isIsoTimestamp(raw.createdAt)) {
    fail(`${label} has an invalid creation time.`);
  }

  return {
    id: nonEmptyString(raw.id, `${label} id`),
    title: nonEmptyString(raw.title, `${label} title`),
    type: type as TaskPeriod,
    startDate: String(startDate),
    endDate: String(endDate),
    doneAt: doneAt as string | null,
    createdAt: String(raw.createdAt),
  };
}

function parseHabit(raw: unknown, index: number): Habit {
  const label = `Habit ${index + 1}`;
  if (!isRecord(raw)) {
    fail(`${label} is not an object.`);
  }
  if (typeof raw.active !== 'boolean') {
    fail(`${label} has an invalid active flag.`);
  }
  if (!isIsoTimestamp(raw.createdAt)) {
    fail(`${label} has an invalid creation time.`);
  }

  return {
    id: nonEmptyString(raw.id, `${label} id`),
    title: nonEmptyString(raw.title, `${label} title`),
    active: raw.active,
    createdAt: String(raw.createdAt),
  };
}

function parseHabitLog(raw: unknown, index: number): HabitLog {
  const label = `Habit log ${index + 1}`;
  if (!isRecord(raw)) {
    fail(`${label} is not an object.`);
  }
  const date = raw.date;
  if (!isValidDateString(String(date))) {
    fail(`${label} has an invalid date.`);
  }

  return {
    habitId: nonEmptyString(raw.habitId, `${label} habit id`),
    date: String(date),
  };
}

function parseSettings(raw: unknown): Record<string, string> {
  if (!isRecord(raw)) {
    fail('Backup settings must be an object.');
  }

  const settings: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (key.trim() === '' || typeof value !== 'string') {
      fail('Backup settings contain an invalid key or value.');
    }
    settings[key] = value;
  }

  const themeMode = settings[THEME_SETTING_KEY];
  if (normalizeThemeMode(themeMode) !== themeMode) {
    fail('Backup theme mode is invalid.');
  }

  const threshold = Number(settings[GOAL_THRESHOLD_SETTING_KEY]);
  if (
    !Number.isInteger(threshold) ||
    threshold < MIN_GOAL_THRESHOLD ||
    threshold > MAX_GOAL_THRESHOLD
  ) {
    fail(
      `Backup goal threshold must be a whole number from ${MIN_GOAL_THRESHOLD} to ${MAX_GOAL_THRESHOLD}.`,
    );
  }

  return settings;
}

function ensureUnique(values: string[], label: string): void {
  const seen = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) {
      fail(`Duplicate ${label} id "${value}" found in backup.`);
    }
    seen.add(value);
  }
}

/**
 * Validates a backup before any database write. Every field is checked so a
 * malformed or edited file cannot leave the app in a half-restored state.
 */
export function parseBackupJson(json: string): BackupPayload {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    fail('This file is not valid JSON.');
  }

  if (!isRecord(raw)) {
    fail('Backup must be a JSON object.');
  }
  if (raw.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    fail(`Unsupported backup schema version. Expected version ${BACKUP_SCHEMA_VERSION}.`);
  }
  if (!isIsoTimestamp(raw.exportedAt)) {
    fail('Backup has an invalid export date.');
  }
  if (!isRecord(raw.data)) {
    fail('Backup data is missing.');
  }

  const rawData = raw.data;
  if (!Array.isArray(rawData.tasks)) fail('Backup tasks must be a list.');
  if (!Array.isArray(rawData.habits)) fail('Backup habits must be a list.');
  if (!Array.isArray(rawData.habitLogs)) fail('Backup habit logs must be a list.');

  const tasks = rawData.tasks.map(parseTask);
  const habits = rawData.habits.map(parseHabit);
  const habitLogs = rawData.habitLogs.map(parseHabitLog);
  const settings = parseSettings(rawData.settings);

  ensureUnique(tasks.map(task => task.id), 'task');
  ensureUnique(habits.map(habit => habit.id), 'habit');

  const logKeys = new Set<string>();
  for (const log of habitLogs) {
    const key = `${log.habitId}\u0000${log.date}`;
    if (logKeys.has(key)) {
      fail(`Duplicate habit log for ${log.date} found in backup.`);
    }
    logKeys.add(key);
  }

  const habitIds = new Set(habits.map(habit => habit.id));
  for (const log of habitLogs) {
    if (!habitIds.has(log.habitId)) {
      fail(`Habit log references missing habit "${log.habitId}".`);
    }
  }

  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: String(raw.exportedAt),
    app: isRecord(raw.app)
      ? {
          name: String(raw.app.name ?? 'ToDo'),
          version: String(raw.app.version ?? '1.0'),
        }
      : { name: 'ToDo', version: '1.0' },
    data: { tasks, habits, habitLogs, settings },
  };
}

export function describeBackup(backup: BackupPayload): string {
  const { tasks, habits, habitLogs } = backup.data;
  return `${tasks.length} tasks, ${habits.length} habits, ${habitLogs.length} logs`;
}
