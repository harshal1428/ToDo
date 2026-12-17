import { buildDevSeedPlan } from '../src/utils/devSeed';

describe('dev seed plan', () => {
  test('produces tasks and habit logs in the past only', () => {
    const today = '2026-03-11';
    const plan = buildDevSeedPlan(today);

    expect(plan.tasks.length).toBeGreaterThanOrEqual(80);
    expect(plan.habits).toHaveLength(3);
    expect(plan.habitLogs.length).toBeGreaterThan(50);

    // Tasks are created with their own "today" set to the past day/period.
    expect(plan.tasks.every(t => t.today < today)).toBe(true);
    expect(plan.tasks.some(t => t.type === 'daily')).toBe(true);
    expect(plan.tasks.some(t => t.type === 'weekly')).toBe(true);
    expect(plan.tasks.some(t => t.type === 'monthly')).toBe(true);
    expect(plan.tasks.some(t => t.type === 'yearly')).toBe(true);

    expect(plan.habitLogs.every(log => log.date < today)).toBe(true);
    expect(new Set(plan.habitLogs.map(log => log.date)).size).toBeGreaterThan(50);
  });
});
