import type { HabitCompletionRate } from '../repositories/habitRepository';
import type { Task } from '../types/domain';
import { calculatePercent } from './date';

export type GoalStatus = 'in-progress' | 'achieved' | 'missed';

export interface GoalSummary {
  total: number;
  done: number;
  percent: number;
  status: GoalStatus;
  achieved: boolean;
  label: string;
}

export function calculateGoalStatus(
  done: number,
  total: number,
  threshold: number,
  isFinished: boolean,
): GoalSummary {
  const percent = calculatePercent(done, total);
  const achieved = total > 0 && percent >= threshold;
  const status: GoalStatus =
    total === 0
      ? 'in-progress'
      : !isFinished
        ? 'in-progress'
        : achieved
          ? 'achieved'
          : 'missed';

  return {
    total,
    done,
    percent,
    status,
    achieved,
    label: total === 0 ? 'No goals set' : `${done}/${total}`,
  };
}

export function statusText(status: GoalStatus): string {
  switch (status) {
    case 'achieved':
      return 'Achieved';
    case 'missed':
      return 'Missed';
    case 'in-progress':
    default:
      return 'In progress';
  }
}

export interface WeeklyChartPoint {
  label: string;
  percent: number;
  startDate: string;
  endDate: string;
}

export function buildWeeklyChart(
  weeks: Array<{ startDate: string; endDate: string; label: string }>,
  summaries: Array<{ total: number; done: number }>,
): WeeklyChartPoint[] {
  return weeks.map((week, index) => ({
    ...week,
    percent: calculatePercent(summaries[index]?.done ?? 0, summaries[index]?.total ?? 0),
  }));
}

export interface HabitStatsSummary {
  currentStreak: number;
  bestStreak: number;
  weeklyCompletion: HabitCompletionRate;
  monthlyCompletion: HabitCompletionRate;
}

export function buildHabitStats(input: HabitStatsSummary): HabitStatsSummary {
  // Pure wrapper keeps division/rate normalization in one place.
  const normalize = (rate: HabitCompletionRate): HabitCompletionRate => ({
    completed: rate.possible === 0 ? 0 : rate.completed,
    possible: rate.possible,
    percent: rate.possible === 0 ? 0 : calculatePercent(rate.completed, rate.possible),
  });

  return {
    currentStreak: Math.max(0, input.currentStreak),
    bestStreak: Math.max(0, input.bestStreak),
    weeklyCompletion: normalize(input.weeklyCompletion),
    monthlyCompletion: normalize(input.monthlyCompletion),
  };
}

export function countDone(tasks: Task[]): { done: number; total: number } {
  return {
    done: tasks.filter(task => task.doneAt !== null).length,
    total: tasks.length,
  };
}
