import { createTask, getActiveTasks, getHistoryTasks, toggleTaskDone, getTaskCompletionSummaryForRange, queryHistoryTasks, countHistoryTasks } from '../src/repositories/taskRepository';
import {
  archiveHabit,
  createHabit,
  getActiveHabits,
  getBestHabitStreak,
  getHabitCompletionRateForRange,
  getOverallHabitStreak,
  setHabitCompletion,
} from '../src/repositories/habitRepository';
import { calculatePercent, getPeriodRange } from '../src/utils/date';

type Row = Record<string, any>;

type DbState = {
  tasks: Row[];
  habits: Row[];
  habit_logs: Row[];
  settings: Row[];
};

function createFakeDb() {
  const state: DbState = {
    tasks: [],
    habits: [],
    habit_logs: [],
    settings: [],
  };

  const normalize = (sql: string) => sql.replace(/\s+/g, ' ').trim().toLowerCase();

  const queryAll = <T>(sql: string, params: any[] = []): T[] => {
    const s = normalize(sql);

    if (s.startsWith('select') && s.includes('from tasks')) {
      // history count query
      if (s.includes('count(*) as total') && s.includes('where end_date < ?')) {
        const today = params[0];
        let rows = state.tasks.filter(t => t.end_date < today);
        if (s.includes('type = ?')) {
          rows = rows.filter(t => t.type === params[1]);
        }
        if (s.includes('done_at is not null')) {
          rows = rows.filter(t => t.done_at != null);
        } else if (s.includes('done_at is null')) {
          rows = rows.filter(t => t.done_at == null);
        }
        if (s.includes('lower(title) like ?')) {
          const needle = String(params[params.length - 1] ?? '').toLowerCase().replace(/%/g, '');
          rows = rows.filter(t => String(t.title).toLowerCase().includes(needle));
        }
        return [{ total: rows.length } as any];
      }

      // summary query
      if (s.includes('count(*) as total') && s.includes('sum(case when done_at is not null')) {
        const [type, startDate, endDate] = params;
        const rows = state.tasks.filter(
          t => t.type === type && t.start_date === startDate && t.end_date === endDate,
        );
        const total = rows.length;
        const done = rows.filter(t => t.done_at != null).length;
        return [{ total, done } as any];
      }

      // active tasks by type
      if (s.includes('where type = ?') && s.includes('start_date <= ?') && s.includes('end_date >= ?')) {
        const [type, today, today2] = params;
        return state.tasks
          .filter(t => t.type === type && t.start_date <= today && t.end_date >= today2)
          .sort((a, b) => {
            const ad = a.done_at != null ? 1 : 0;
            const bd = b.done_at != null ? 1 : 0;
            if (ad !== bd) return ad - bd;
            return String(b.created_at).localeCompare(String(a.created_at));
          }) as T[];
      }

      // history tasks
      if (s.includes('where end_date < ?')) {
        const today = params[0];
        let rows = state.tasks.filter(t => t.end_date < today);
        const wherePart = s.includes('order by') ? s.split('order by')[0] : s;

        if (wherePart.includes('type = ?')) {
          const type = params[1];
          rows = rows.filter(t => t.type === type);
        }
        if (wherePart.includes('done_at is not null')) {
          rows = rows.filter(t => t.done_at != null);
        } else if (wherePart.includes('done_at is null')) {
          rows = rows.filter(t => t.done_at == null);
        }
        if (wherePart.includes('lower(title) like ?')) {
          const needle = String(params[params.length - 3] ?? '').toLowerCase().replace(/%/g, '');
          rows = rows.filter(t => String(t.title).toLowerCase().includes(needle));
        }

        rows.sort((a, b) => String(b.end_date).localeCompare(String(a.end_date)) || String(b.created_at).localeCompare(String(a.created_at)));

        if (s.includes('limit ? offset ?')) {
          const limit = Number(params[params.length - 2]);
          const offset = Number(params[params.length - 1]);
          return rows.slice(offset, offset + limit) as T[];
        }
        return rows as T[];
      }

      // active tasks (all)
      if (s.includes('where start_date <= ?') && s.includes('end_date >= ?')) {
        const [today, today2] = params;
        return state.tasks
          .filter(t => t.start_date <= today && t.end_date >= today2)
          .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))) as T[];
      }

      // task by id
      if (s.includes('where id = ?')) {
        const [id] = params;
        return state.tasks.filter(t => t.id === id) as T[];
      }

      return [...state.tasks] as T[];
    }

    if (s.startsWith('select') && s.includes('from habits')) {
      if (s.includes('count(*) as count') && s.includes('where active = 1')) {
        return [{ count: state.habits.filter(h => h.active === 1).length } as any];
      }
      if (s.includes('where active = 1')) {
        return state.habits
          .filter(h => h.active === 1)
          .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))) as T[];
      }
      if (s.includes('where id = ?')) {
        const [id] = params;
        return state.habits.filter(h => h.id === id) as T[];
      }
      return [...state.habits] as T[];
    }

    if (s.startsWith('select') && s.includes('from habit_logs')) {
      // grouped by date with in clause
      if (s.includes('group by date') && s.includes('in (')) {
        const habitIds = params;
        const map = new Map<string, number>();
        for (const log of state.habit_logs) {
          if (habitIds.includes(log.habit_id)) {
            map.set(log.date, (map.get(log.date) ?? 0) + 1);
          }
        }
        return Array.from(map.entries()).map(([date, count]) => ({ date, count } as any));
      }

      if (s.includes('group by date') && !s.includes('in (')) {
        const map = new Map<string, number>();
        for (const log of state.habit_logs) {
          map.set(log.date, (map.get(log.date) ?? 0) + 1);
        }
        return Array.from(map.entries()).map(([date, count]) => ({ date, count } as any));
      }

      // range with join habits active
      if (s.includes('inner join habits') && s.includes('h.active = 1') && s.includes('hl.date >= ?') && s.includes('hl.date <= ?')) {
        const [startDate, endDate] = params;
        const activeIds = new Set(state.habits.filter(h => h.active === 1).map(h => h.id));
        const count = state.habit_logs.filter(l => activeIds.has(l.habit_id) && l.date >= startDate && l.date <= endDate).length;
        return [{ count } as any];
      }

      if (s.includes('where date = ? and habit_id in')) {
        const [date, ...habitIds] = params;
        const count = state.habit_logs.filter(l => l.date === date && habitIds.includes(l.habit_id)).length;
        return [{ count } as any];
      }

      if (s.includes('where habit_id = ? and date = ?')) {
        const [habitId, date] = params;
        const count = state.habit_logs.filter(l => l.habit_id === habitId && l.date === date).length;
        return [{ count } as any];
      }

      if (s.includes('where date = ?')) {
        const [date] = params;
        return state.habit_logs.filter(l => l.date === date) as T[];
      }

      if (s.includes('where date >= ? and date <= ?')) {
        const [startDate, endDate] = params;
        return state.habit_logs
          .filter(l => l.date >= startDate && l.date <= endDate)
          .sort((a, b) => String(a.date).localeCompare(String(b.date))) as T[];
      }

      return [...state.habit_logs] as T[];
    }

    if (s.startsWith('select') && s.includes('from settings')) {
      if (s.includes('where key = ?')) {
        const [key] = params;
        return state.settings.filter(r => r.key === key) as T[];
      }
      return [...state.settings] as T[];
    }

    return [] as T[];
  };

  const executeSync = (sql: string, params: any[] = []) => {
    const s = normalize(sql);

    if (s.startsWith('insert into tasks')) {
      const [id, title, type, start_date, end_date, done_at, created_at] = params;
      state.tasks.push({ id, title, type, start_date, end_date, done_at, created_at });
      return { rows: [], rowsAffected: 1 };
    }

    if (s.startsWith('update tasks set done_at = ? where id = ?')) {
      const [doneAt, id] = params;
      const task = state.tasks.find(t => t.id === id);
      if (task) task.done_at = doneAt;
      return { rows: [], rowsAffected: task ? 1 : 0 };
    }

    if (s.startsWith('update tasks set title = ?')) {
      const [title, type, start_date, end_date, done_at, id] = params;
      const task = state.tasks.find(t => t.id === id);
      if (task) {
        Object.assign(task, { title, type, start_date, end_date, done_at });
      }
      return { rows: [], rowsAffected: task ? 1 : 0 };
    }

    if (s.startsWith('delete from tasks where id = ?')) {
      const [id] = params;
      const before = state.tasks.length;
      state.tasks = state.tasks.filter(t => t.id !== id);
      return { rows: [], rowsAffected: before - state.tasks.length };
    }

    if (s.startsWith('insert into habits')) {
      const [id, title, created_at] = params;
      state.habits.push({ id, title, active: 1, created_at });
      return { rows: [], rowsAffected: 1 };
    }

    if (s.startsWith('update habits set active = 0')) {
      const [id] = params;
      const habit = state.habits.find(h => h.id === id);
      if (habit) habit.active = 0;
      return { rows: [], rowsAffected: habit ? 1 : 0 };
    }

    if (s.startsWith('update habits set active = 1')) {
      const [id] = params;
      const habit = state.habits.find(h => h.id === id);
      if (habit) habit.active = 1;
      return { rows: [], rowsAffected: habit ? 1 : 0 };
    }

    if (s.startsWith('insert or ignore into habit_logs')) {
      const [habit_id, date] = params;
      const exists = state.habit_logs.some(l => l.habit_id === habit_id && l.date === date);
      if (!exists) state.habit_logs.push({ habit_id, date });
      return { rows: [], rowsAffected: exists ? 0 : 1 };
    }

    if (s.startsWith('delete from habit_logs where habit_id = ? and date = ?')) {
      const [habit_id, date] = params;
      const before = state.habit_logs.length;
      state.habit_logs = state.habit_logs.filter(l => !(l.habit_id === habit_id && l.date === date));
      return { rows: [], rowsAffected: before - state.habit_logs.length };
    }

    if (s.startsWith('insert into settings') || s.startsWith('insert or ignore into settings')) {
      const [key, value] = params;
      const existing = state.settings.find(r => r.key === key);
      if (existing) {
        if (s.includes('on conflict')) existing.value = value;
      } else {
        state.settings.push({ key, value });
      }
      return { rows: [], rowsAffected: 1 };
    }

    return { rows: [], rowsAffected: 0 };
  };

  return { state, queryAll, queryOne: <T>(sql: string, params: any[] = []) => queryAll<T>(sql, params)[0], executeSync };
}

const mockFake = createFakeDb();

jest.mock('../src/db/database', () => ({
  queryAll: (sql: string, params?: any[]) => mockFake.queryAll(sql, params ?? []),
  queryOne: (sql: string, params?: any[]) => mockFake.queryOne(sql, params ?? []),
  executeSync: (sql: string, params?: any[]) => mockFake.executeSync(sql, params ?? []),
  runInTransaction: (fn: () => void) => fn(),
}));

describe('task repository logic', () => {
  beforeEach(() => {
    mockFake.state.tasks = [];
    mockFake.state.habits = [];
    mockFake.state.habit_logs = [];
    mockFake.state.settings = [];
  });

  test('creates a task with the correct lifetime for its period', () => {
    const daily = createTask({ title: 'Daily', type: 'daily', today: '2026-03-05' });
    expect(daily.startDate).toBe('2026-03-05');
    expect(daily.endDate).toBe('2026-03-05');

    const weekly = createTask({ title: 'Weekly', type: 'weekly', today: '2026-03-05' }); // Thu
    expect(weekly.startDate).toBe('2026-03-02'); // Monday
    expect(weekly.endDate).toBe('2026-03-08'); // Sunday

    const monthly = createTask({ title: 'Monthly', type: 'monthly', today: '2024-02-29' });
    expect(monthly.startDate).toBe('2024-02-01');
    expect(monthly.endDate).toBe('2024-02-29');

    const yearly = createTask({ title: 'Yearly', type: 'yearly', today: '2026-12-17' });
    expect(yearly.startDate).toBe('2026-01-01');
    expect(yearly.endDate).toBe('2026-12-31');
  });

  test('active tasks include only current-period tasks; history includes expired ones', () => {
    createTask({ title: 'Today', type: 'daily', today: '2026-03-05' });
    createTask({ title: 'Old daily', type: 'daily', today: '2026-03-04' });
    createTask({ title: 'This week', type: 'weekly', today: '2026-03-05' });
    createTask({ title: 'Last month', type: 'monthly', today: '2026-02-10' });

    const active = getActiveTasks('2026-03-05');
    const titles = active.map(t => t.title).sort();
    expect(titles).toEqual(['This week', 'Today']);

    const history = getHistoryTasks('2026-03-05');
    const historyTitles = history.map(t => t.title).sort();
    expect(historyTitles).toEqual(['Last month', 'Old daily']);
  });

  test('history boundary: end_date equal to today stays out, yesterday is included', () => {
    createTask({ title: 'Boundary today', type: 'daily', today: '2026-03-05' });
    createTask({ title: 'Yesterday', type: 'daily', today: '2026-03-04' });

    const history = getHistoryTasks('2026-03-05').map(t => t.title);
    expect(history).toContain('Yesterday');
    expect(history).not.toContain('Boundary today');
  });

  test('history query supports type/status/search filters and count', () => {
    createTask({ title: 'Old daily', type: 'daily', today: '2026-03-04' });
    createTask({ title: 'Old weekly', type: 'weekly', today: '2026-02-25' });
    const oldWeekly = mockFake.state.tasks.find(t => t.title === 'Old weekly');
    if (oldWeekly) oldWeekly.done_at = '2026-02-28T10:00:00.000Z';

    expect(queryHistoryTasks({ today: '2026-03-05' }).map(t => t.title)).toEqual([
      'Old daily',
      'Old weekly',
    ]);
    expect(queryHistoryTasks({ today: '2026-03-05', type: 'daily' }).map(t => t.title)).toEqual([
      'Old daily',
    ]);
    expect(queryHistoryTasks({ today: '2026-03-05', status: 'done' }).map(t => t.title)).toEqual([
      'Old weekly',
    ]);
    expect(queryHistoryTasks({ today: '2026-03-05', search: 'week' }).map(t => t.title)).toEqual([
      'Old weekly',
    ]);
    expect(countHistoryTasks({ today: '2026-03-05' })).toBe(2);
  });

  test('toggling done marks and unmarks a task', () => {
    const task = createTask({ title: 'Toggle me', type: 'daily', today: '2026-03-05' });
    expect(task.doneAt).toBeNull();

    const done = toggleTaskDone(task.id, '2026-03-05T10:00:00.000Z');
    expect(done?.doneAt).toBe('2026-03-05T10:00:00.000Z');

    const undone = toggleTaskDone(task.id);
    expect(undone?.doneAt).toBeNull();
  });

  test('goal percent is calculated from done/total for a specific period range', () => {
    const range = getPeriodRange('weekly', '2026-03-05'); // Mon 2026-03-02 .. Sun 2026-03-08
    createTask({ title: 'A', type: 'weekly', today: '2026-03-05' });
    createTask({ title: 'B', type: 'weekly', today: '2026-03-05' });
    createTask({ title: 'C', type: 'weekly', today: '2026-03-05' });
    // A task in a different week should not count
    createTask({ title: 'Other week', type: 'weekly', today: '2026-03-12' });

    const tasksInRange = mockFake.state.tasks.filter(
      t => t.type === 'weekly' && t.start_date === range.startDate && t.end_date === range.endDate,
    );
    // mark 2 done
    mockFake.executeSync('UPDATE tasks SET done_at = ? WHERE id = ?', ['2026-03-06T09:00:00Z', tasksInRange[0].id]);
    mockFake.executeSync('UPDATE tasks SET done_at = ? WHERE id = ?', ['2026-03-06T10:00:00Z', tasksInRange[1].id]);

    const summary = getTaskCompletionSummaryForRange('weekly', range.startDate, range.endDate);
    expect(summary.total).toBe(3);
    expect(summary.done).toBe(2);
    expect(summary.missed).toBe(1);
    expect(summary.percent).toBe(67);
    expect(calculatePercent(summary.done, summary.total)).toBe(summary.percent);
  });
});

describe('habit repository logic', () => {
  beforeEach(() => {
    mockFake.state.tasks = [];
    mockFake.state.habits = [];
    mockFake.state.habit_logs = [];
    mockFake.state.settings = [];
  });

  test('logs completion per date and toggles independently per day', () => {
    const habit = createHabit('Read');
    expect(getActiveHabits()).toHaveLength(1);

    setHabitCompletion(habit.id, '2026-03-05', true);
    setHabitCompletion(habit.id, '2026-03-06', true);
    expect(mockFake.state.habit_logs).toEqual(
      expect.arrayContaining([
        { habit_id: habit.id, date: '2026-03-05' },
        { habit_id: habit.id, date: '2026-03-06' },
      ]),
    );

    // untick one day only
    setHabitCompletion(habit.id, '2026-03-05', false);
    expect(mockFake.state.habit_logs).toHaveLength(1);
    expect(mockFake.state.habit_logs[0].date).toBe('2026-03-06');
  });

  test('archiving a habit keeps its logs (soft delete)', () => {
    const habit = createHabit('Meditate');
    setHabitCompletion(habit.id, '2026-03-01', true);
    setHabitCompletion(habit.id, '2026-03-02', true);

    archiveHabit(habit.id);

    expect(getActiveHabits()).toHaveLength(0);
    // logs remain
    expect(mockFake.state.habit_logs).toHaveLength(2);
    expect(mockFake.state.habit_logs.every(l => l.habit_id === habit.id)).toBe(true);
  });

  test('computes weekly/monthly completion rate and overall streak', () => {
    const h1 = createHabit('H1');
    const h2 = createHabit('H2');

    // Week of 2026-03-05 (Mon 2026-03-02..Sun 2026-03-08), today is 2026-03-05 (Thu)
    // Possible days counted up to today: Mon,Tue,Wed,Thu = 4 days * 2 habits = 8 possible
    setHabitCompletion(h1.id, '2026-03-02', true);
    setHabitCompletion(h2.id, '2026-03-02', true);
    setHabitCompletion(h1.id, '2026-03-03', true);
    setHabitCompletion(h2.id, '2026-03-03', true);
    setHabitCompletion(h1.id, '2026-03-04', true);
    // 2026-03-04 h2 missing
    setHabitCompletion(h1.id, '2026-03-05', true);
    setHabitCompletion(h2.id, '2026-03-05', true);

    const rate = getHabitCompletionRateForRange('2026-03-02', '2026-03-08', '2026-03-05');
    expect(rate.possible).toBe(8); // 4 days * 2 habits
    expect(rate.completed).toBe(7);
    expect(rate.percent).toBe(88);

    // Overall streak: 2026-03-05 all done (yes), 2026-03-04 not all done (h2 missing) => streak 1
    expect(getOverallHabitStreak('2026-03-05')).toBe(1);

    // Make 2026-03-04 complete too
    setHabitCompletion(h2.id, '2026-03-04', true);
    expect(getOverallHabitStreak('2026-03-05')).toBe(4); // 02,03,04,05
  });

  test('best habit streak handles gaps', () => {
    const h1 = createHabit('Streak habit');
    const h2 = createHabit('Second habit');
    for (const date of ['2026-04-01', '2026-04-02', '2026-04-03']) {
      setHabitCompletion(h1.id, date, true);
      setHabitCompletion(h2.id, date, true);
    }
    // Gap on 2026-04-04, then two more full days.
    for (const date of ['2026-04-05', '2026-04-06']) {
      setHabitCompletion(h1.id, date, true);
      setHabitCompletion(h2.id, date, true);
    }

    expect(getBestHabitStreak()).toBe(3);
  });
});
