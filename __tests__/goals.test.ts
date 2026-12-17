import { calculateGoalStatus, buildWeeklyChart, countDone } from '../src/utils/goals';
import { getPeriodRange, getStartOfWeek, addDays } from '../src/utils/date';

describe('goal calculations', () => {
  test('zero tasks stays calm at 0% and no divide-by-zero', () => {
    const goal = calculateGoalStatus(0, 0, 80, true);
    expect(goal.percent).toBe(0);
    expect(goal.achieved).toBe(false);
    expect(goal.status).toBe('in-progress');
    expect(goal.label).toBe('No goals set');
  });

  test('exactly at threshold is achieved', () => {
    const goal = calculateGoalStatus(8, 10, 80, true);
    expect(goal.percent).toBe(80);
    expect(goal.achieved).toBe(true);
    expect(goal.status).toBe('achieved');
  });

  test('just below threshold is missed when finished, in progress otherwise', () => {
    expect(calculateGoalStatus(7, 10, 80, true).status).toBe('missed');
    expect(calculateGoalStatus(7, 10, 80, false).status).toBe('in-progress');
  });

  test('week crossing a month uses Monday-Sunday range', () => {
    const range = getPeriodRange('weekly', '2026-03-31'); // Tuesday
    expect(range).toEqual({ startDate: '2026-03-30', endDate: '2026-04-05' });
    expect(getStartOfWeek('2026-01-01')).toBe('2025-12-29');
  });

  test('best streak with gaps', () => {
    const dates = [
      '2026-03-01', '2026-03-02', '2026-03-03', // 3
      '2026-03-05', '2026-03-06', // gap then 2
    ];
    let best = 0;
    let current = 0;
    let previous: string | null = null;
    for (const date of dates) {
      current = previous && addDays(previous, 1) === date ? current + 1 : 1;
      best = Math.max(best, current);
      previous = date;
    }
    expect(best).toBe(3);
  });

  test('weekly chart shows percent per week', () => {
    const points = buildWeeklyChart(
      [
        { startDate: '2026-03-02', endDate: '2026-03-08', label: '2 Mar' },
        { startDate: '2026-03-09', endDate: '2026-03-15', label: '9 Mar' },
      ],
      [{ done: 1, total: 2 }, { done: 0, total: 0 }],
    );
    expect(points.map(p => p.percent)).toEqual([50, 0]);
  });

  test('countDone counts done tasks', () => {
    expect(countDone([{ doneAt: 'x' }, { doneAt: null }] as any)).toEqual({ done: 1, total: 2 });
  });
});
