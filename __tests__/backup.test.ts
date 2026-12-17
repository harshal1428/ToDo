import type { BackupPayload } from '../src/types/backup';

jest.mock('../src/db/database', () => {
  const state: {
    tasks: Record<string, any>[];
    habits: Record<string, any>[];
    habit_logs: Record<string, any>[];
    settings: Record<string, any>[];
  } = { tasks: [], habits: [], habit_logs: [], settings: [] };

  const normalize = (sql: string) => sql.replace(/\s+/g, ' ').trim().toLowerCase();

  const queryAll = (sql: string): Record<string, any>[] => {
    const s = normalize(sql);
    if (s.includes('from tasks')) return [...state.tasks];
    if (s.includes('from habits')) return [...state.habits];
    if (s.includes('from habit_logs')) return [...state.habit_logs];
    if (s.includes('from settings')) return [...state.settings];
    return [];
  };

  const executeSync = (sql: string, params: any[] = []) => {
    const s = normalize(sql);

    if (s.startsWith('delete from tasks')) state.tasks = [];
    else if (s.startsWith('delete from habits')) state.habits = [];
    else if (s.startsWith('delete from habit_logs')) state.habit_logs = [];
    else if (s.startsWith('delete from settings')) state.settings = [];
    else if (s.startsWith('insert or ignore into tasks')) {
      const [id, title, type, start_date, end_date, done_at, created_at] = params;
      if (!state.tasks.some(row => row.id === id)) {
        state.tasks.push({ id, title, type, start_date, end_date, done_at, created_at });
      }
    } else if (s.startsWith('insert or ignore into habits')) {
      const [id, title, active, created_at] = params;
      if (!state.habits.some(row => row.id === id)) {
        state.habits.push({ id, title, active, created_at });
      }
    } else if (s.startsWith('insert or ignore into habit_logs')) {
      const [habit_id, date] = params;
      if (!state.habit_logs.some(row => row.habit_id === habit_id && row.date === date)) {
        state.habit_logs.push({ habit_id, date });
      }
    } else if (s.startsWith('insert into settings')) {
      const [key, value] = params;
      const existing = state.settings.find(row => row.key === key);
      if (existing) {
        if (!s.includes('insert or ignore')) existing.value = value;
      } else {
        state.settings.push({ key, value });
      }
    }

    return { rows: [], rowsAffected: 1 };
  };

  const runInTransaction = (work: () => void) => {
    const snapshot = JSON.parse(JSON.stringify(state));
    try {
      work();
    } catch (error) {
      state.tasks = snapshot.tasks;
      state.habits = snapshot.habits;
      state.habit_logs = snapshot.habit_logs;
      state.settings = snapshot.settings;
      throw error;
    }
  };

  return {
    __state: state,
    queryAll,
    queryOne: (sql: string, _params: any[] = []) => queryAll(sql)[0],
    executeSync,
    runInTransaction,
  };
});

import { applyBackup, createBackup } from '../src/repositories/backupRepository';
import { importBackupFromJson } from '../src/services/backupService';
import { parseBackupJson } from '../src/utils/backupValidation';

const db = require('../src/db/database');

function makeBackup(): BackupPayload {
  return {
    schemaVersion: 1,
    exportedAt: '2026-03-05T10:00:00.000Z',
    app: { name: 'ToDo', version: '1.0' },
    data: {
      tasks: [
        {
          id: 't1',
          title: 'Weekly review',
          type: 'weekly',
          startDate: '2026-03-02',
          endDate: '2026-03-08',
          doneAt: '2026-03-05T18:00:00.000Z',
          createdAt: '2026-03-01T09:00:00.000Z',
        },
        {
          id: 't2',
          title: 'Old habit check',
          type: 'daily',
          startDate: '2026-02-01',
          endDate: '2026-02-01',
          doneAt: null,
          createdAt: '2026-02-01T09:00:00.000Z',
        },
      ],
      habits: [
        {
          id: 'h1',
          title: 'Morning walk',
          active: true,
          createdAt: '2026-02-01T08:00:00.000Z',
        },
      ],
      habitLogs: [{ habitId: 'h1', date: '2026-03-04' }],
      settings: {
        theme_mode: 'dark',
        goal_threshold: '90',
      },
    },
  };
}

function seedDatabase(backup: BackupPayload): void {
  db.__state.tasks = backup.data.tasks.map(task => ({
    id: task.id,
    title: task.title,
    type: task.type,
    start_date: task.startDate,
    end_date: task.endDate,
    done_at: task.doneAt,
    created_at: task.createdAt,
  }));
  db.__state.habits = backup.data.habits.map(habit => ({
    id: habit.id,
    title: habit.title,
    active: habit.active ? 1 : 0,
    created_at: habit.createdAt,
  }));
  db.__state.habit_logs = backup.data.habitLogs.map(log => ({
    habit_id: log.habitId,
    date: log.date,
  }));
  db.__state.settings = Object.entries(backup.data.settings).map(([key, value]) => ({
    key,
    value,
  }));
}

function clearDatabase(): void {
  db.__state.tasks = [];
  db.__state.habits = [];
  db.__state.habit_logs = [];
  db.__state.settings = [];
}

beforeEach(clearDatabase);

describe('backup export/import', () => {
  test('export then replace import round trips identical data', () => {
    seedDatabase(makeBackup());
    const exported = createBackup('2026-03-05T10:00:00.000Z');
    const json = JSON.stringify(exported);
    const parsed = parseBackupJson(json);

    clearDatabase();
    applyBackup(parsed, 'replace');

    expect(createBackup('2026-03-05T10:00:00.000Z')).toEqual(exported);
  });

  test('invalid files are rejected without changing the database', () => {
    seedDatabase(makeBackup());
    const before = JSON.stringify(db.__state);

    const duplicateTask = makeBackup();
    duplicateTask.data.tasks[1].id = duplicateTask.data.tasks[0].id;
    expect(() =>
      importBackupFromJson(JSON.stringify(duplicateTask), 'replace'),
    ).toThrow(/Duplicate task id/);
    expect(JSON.stringify(db.__state)).toBe(before);

    const badThreshold = makeBackup();
    badThreshold.data.settings.goal_threshold = '49';
    expect(() =>
      importBackupFromJson(JSON.stringify(badThreshold), 'replace'),
    ).toThrow(/whole number from 50 to 100/);
    expect(JSON.stringify(db.__state)).toBe(before);

    const orphanLog = makeBackup();
    orphanLog.data.habitLogs[0].habitId = 'missing';
    expect(() =>
      importBackupFromJson(JSON.stringify(orphanLog), 'replace'),
    ).toThrow(/missing habit/);
    expect(JSON.stringify(db.__state)).toBe(before);
  });

  test('merge adds new rows without duplicating existing ids', () => {
    const existing = makeBackup();
    existing.data.tasks = existing.data.tasks.slice(0, 1);
    existing.data.habitLogs = [];
    existing.data.settings = { theme_mode: 'light', goal_threshold: '80' };
    seedDatabase(existing);

    const incoming = makeBackup();
    incoming.data.tasks.push({
      id: 't3',
      title: 'New task',
      type: 'daily',
      startDate: '2026-03-06',
      endDate: '2026-03-06',
      doneAt: null,
      createdAt: '2026-03-05T12:00:00.000Z',
    });
    incoming.data.habits.push({
      id: 'h2',
      title: 'Evening reading',
      active: false,
      createdAt: '2026-03-02T08:00:00.000Z',
    });
    incoming.data.habitLogs.push({ habitId: 'h2', date: '2026-03-04' });

    applyBackup(incoming, 'merge');

    expect(db.__state.tasks.map((row: any) => row.id)).toEqual(['t1', 't2', 't3']);
    expect(db.__state.habits.map((row: any) => row.id)).toEqual(['h1', 'h2']);
    expect(db.__state.habit_logs).toHaveLength(2);
    expect(db.__state.settings.find((row: any) => row.key === 'theme_mode').value).toBe('light');
  });
});
