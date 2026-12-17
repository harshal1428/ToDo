export interface ProgressSummary {
  total: number;
  done: number;
  percent: number;
  label: string;
}

export function calculateProgress(done: number, total: number): ProgressSummary {
  const safeTotal = Math.max(0, total);
  const safeDone = Math.min(Math.max(0, done), safeTotal);
  const percent = safeTotal === 0 ? 0 : Math.round((safeDone / safeTotal) * 100);
  return {
    total: safeTotal,
    done: safeDone,
    percent,
    label: `${safeDone} of ${safeTotal} done`,
  };
}

export function calculateTodayProgress(input: {
  dailyTasksDone: number;
  dailyTasksTotal: number;
  habitsDone: number;
  habitsTotal: number;
}): ProgressSummary {
  return calculateProgress(
    input.dailyTasksDone + input.habitsDone,
    input.dailyTasksTotal + input.habitsTotal,
  );
}

export function calculatePeriodProgress(done: number, total: number): ProgressSummary {
  return calculateProgress(done, total);
}
