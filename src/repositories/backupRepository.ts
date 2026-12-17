import { executeSync, runInTransaction } from '../db/database';
import type { BackupPayload } from '../types/backup';
import { BACKUP_SCHEMA_VERSION } from '../types/backup';
import { getAllHabitLogs, getAllHabits } from './habitRepository';
import {
  getAllSettings,
  getGoalThresholdSetting,
  getThemeModeSetting,
} from './settingsRepository';
import { getAllTasks } from './taskRepository';
import { APP_NAME, APP_VERSION } from '../utils/appInfo';
import { nowIso } from '../utils/id';
import {
  GOAL_THRESHOLD_SETTING_KEY,
  THEME_SETTING_KEY,
} from '../utils/settings';

export type ImportMode = 'replace' | 'merge';

/** Reads the full local dataset into a portable JSON-ready object. */
export function createBackup(exportedAt: string = nowIso()): BackupPayload {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt,
    app: { name: APP_NAME, version: APP_VERSION },
    data: {
      tasks: getAllTasks(),
      habits: getAllHabits(),
      habitLogs: getAllHabitLogs(),
      settings: {
        ...getAllSettings(),
        [THEME_SETTING_KEY]: getThemeModeSetting(),
        [GOAL_THRESHOLD_SETTING_KEY]: String(getGoalThresholdSetting()),
      },
    },
  };
}

function insertTask(task: BackupPayload['data']['tasks'][number]): void {
  executeSync(
    `INSERT OR IGNORE INTO tasks
       (id, title, type, start_date, end_date, done_at, created_at)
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
}

function insertHabit(habit: BackupPayload['data']['habits'][number]): void {
  executeSync(
    `INSERT OR IGNORE INTO habits (id, title, active, created_at)
     VALUES (?, ?, ?, ?)`,
    [habit.id, habit.title, habit.active ? 1 : 0, habit.createdAt],
  );
}

function insertHabitLog(log: BackupPayload['data']['habitLogs'][number]): void {
  executeSync(
    'INSERT OR IGNORE INTO habit_logs (habit_id, date) VALUES (?, ?)',
    [log.habitId, log.date],
  );
}

function insertSetting(key: string, value: string, overwrite: boolean): void {
  const query = overwrite
    ? `INSERT INTO settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    : 'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)';
  executeSync(query, [key, value]);
}

/**
 * Applies a validated backup. Replace wipes user data first; Merge keeps
 * existing rows and adds only unknown ids. All work happens in one transaction,
 * so any SQL error rolls the whole restore back.
 */
export function applyBackup(backup: BackupPayload, mode: ImportMode): void {
  runInTransaction(() => {
    if (mode === 'replace') {
      // Children first to respect the habit_logs FK.
      executeSync('DELETE FROM habit_logs;');
      executeSync('DELETE FROM tasks;');
      executeSync('DELETE FROM habits;');
      executeSync('DELETE FROM settings;');
    }

    for (const task of backup.data.tasks) {
      insertTask(task);
    }
    for (const habit of backup.data.habits) {
      insertHabit(habit);
    }
    for (const log of backup.data.habitLogs) {
      insertHabitLog(log);
    }
    for (const [key, value] of Object.entries(backup.data.settings)) {
      insertSetting(key, value, mode === 'replace');
    }
  });
}
