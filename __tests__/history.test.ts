import {
  buildHabitHeatmap,
  filterHistoryTasks,
  groupHistoryTasks,
  newestFirst,
} from '../src/utils/history';
import type { Task } from '../src/types/domain';

function task(overrides: Partial<Task> & Pick<Task, 'id' | 'title' | 'type'>): Task {
  return {
    startDate: overrides.endDate ?? '2026-03-01',
    endDate: '2026-03-01',
    doneAt: null,
    createdAt: '2026-03-01T09:00:00.000Z',
    ...overrides,
  };
}

describe('history utilities', () => {
  const daily = task({
    id: 'd1',
    title: 'Daily task',
    type: 'daily',
    endDate: '2026-03-05',
    startDate: '2026-03-05',
    doneAt: '2026-03-05T20:00:00.000Z',
  });
  const weekly = task({
    id: 'w1',
    title: 'Weekly chore',
    type: 'weekly',
    startDate: '2026-03-02',
    endDate: '2026-03-08',
  });
  const monthly = task({
    id: 'm1',
    title: 'Monthly review',
    type: 'monthly',
    startDate: '2026-02-01',
    endDate: '2026-02-28',
  });
  const yearly = task({
    id: 'y1',
    title: 'Yearly goal',
    type: 'yearly',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
  });

  test('filters by type, status and search', () => {
    const all = [daily, weekly, monthly, yearly];

    expect(filterHistoryTasks(all, { type: 'weekly', status: 'all', search: '' })).toEqual([weekly]);
    expect(filterHistoryTasks(all, { type: 'all', status: 'done', search: '' })).toEqual([daily]);
    expect(filterHistoryTasks(all, { type: 'all', status: 'missed', search: '' })).toEqual([
      weekly,
      monthly,
      yearly,
    ]);
    expect(
      filterHistoryTasks(all, { type: 'all', status: 'all', search: 'review' }).map(t => t.id),
    ).toEqual(['m1']);
  });

  test('groups by period with readable headers, newest first', () => {
    const groups = groupHistoryTasks(newestFirst([yearly, monthly, weekly, daily]));
    expect(groups.map(g => g.title)).toEqual([
      'Week 2-8 Mar',
      'Thu 5 Mar 2026',
      'February 2026',
      '2025',
    ]);

    // Regression: SectionList calls `section.data.length`; `items` would crash.
    expect(groups.every(group => Array.isArray(group.data))).toBe(true);
    expect(groups[0]?.data.map(t => t.id)).toEqual(['w1']);
  });

  test('heatmap classifies full, partial, missed, future and no-habit days', () => {
    const today = '2026-03-11'; // Wednesday
    const logs = [
      { habitId: 'h1', date: '2026-03-09' },
      { habitId: 'h2', date: '2026-03-09' },
      { habitId: 'h1', date: '2026-03-10' },
    ];

    const days = buildHabitHeatmap(today, ['h1', 'h2'], logs, 2);
    expect(days).toHaveLength(14);

    const byDate = new Map(days.map(day => [day.date, day]));
    expect(byDate.get('2026-03-09')?.status).toBe('full');
    expect(byDate.get('2026-03-10')?.status).toBe('partial');
    expect(byDate.get('2026-03-02')?.status).toBe('missed');
    expect(byDate.get('2026-03-12')?.status).toBe('none');

    const noHabits = buildHabitHeatmap(today, [], logs, 1);
    expect(noHabits[0].status).toBe('none');
  });
});
