import { calculateProgress, calculateTodayProgress } from '../src/utils/progress';
import { selectTodayProgress, selectPeriodProgress } from '../src/store/dashboardSelectors';

describe('progress calculations', () => {
  test('zero tasks/habits returns 0%', () => {
    expect(calculateProgress(0, 0)).toEqual({
      total: 0,
      done: 0,
      percent: 0,
      label: '0 of 0 done',
    });
  });

  test('all done returns 100%', () => {
    expect(calculateProgress(5, 5)).toEqual({
      total: 5,
      done: 5,
      percent: 100,
      label: '5 of 5 done',
    });
  });

  test('partial progress rounds percent', () => {
    expect(calculateProgress(1, 3).percent).toBe(33);
    expect(calculateProgress(2, 3).percent).toBe(67);
  });

  test('habits plus tasks combined', () => {
    const summary = calculateTodayProgress({
      dailyTasksDone: 2,
      dailyTasksTotal: 3,
      habitsDone: 1,
      habitsTotal: 2,
    });

    expect(summary).toEqual({
      total: 5,
      done: 3,
      percent: 60,
      label: '3 of 5 done',
    });
  });

  test('selector combines daily tasks and habit completions', () => {
    const dailyTasks = [
      { id: '1', title: 'A', type: 'daily', startDate: '2026-03-05', endDate: '2026-03-05', doneAt: 'x', createdAt: 'x' },
      { id: '2', title: 'B', type: 'daily', startDate: '2026-03-05', endDate: '2026-03-05', doneAt: null, createdAt: 'x' },
    ] as any;
    const habitIds = ['h1', 'h2'];
    const completions = { h1: true, h2: false };

    expect(selectTodayProgress(dailyTasks, habitIds, completions)).toEqual({
      total: 4,
      done: 2,
      percent: 50,
      label: '2 of 4 done',
    });
  });

  test('period selector counts done tasks', () => {
    const tasks = [
      { doneAt: 'x' },
      { doneAt: null },
      { doneAt: 'y' },
    ] as any;
    expect(selectPeriodProgress(tasks)).toEqual({
      total: 3,
      done: 2,
      percent: 67,
      label: '2 of 3 done',
    });
  });
});
