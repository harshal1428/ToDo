import { create } from 'zustand';
import {
  getTaskCompletionSummaryForRange,
  getTasksForRange,
} from '../repositories/taskRepository';
import {
  getBestHabitStreak,
  getHabitCompletionRateForRange,
  getOverallHabitStreak,
} from '../repositories/habitRepository';
import type { GoalSummary } from '../utils/goals';
import { calculateGoalStatus } from '../utils/goals';
import {
  addDays,
  getEndOfMonth,
  getEndOfWeek,
  getEndOfYear,
  getStartOfMonth,
  getStartOfWeek,
  getStartOfYear,
  getToday,
  type PeriodRange,
} from '../utils/date';

export type GoalPeriod = 'weekly' | 'monthly' | 'yearly';

export interface GoalPeriodState {
  period: GoalPeriod;
  offset: number;
  range: PeriodRange;
  summary: GoalSummary;
  tasks: ReturnType<typeof getTasksForRange>;
}

interface GoalsStoreState {
  offset: number;
  weekly: GoalPeriodState;
  monthly: GoalPeriodState;
  yearly: GoalPeriodState;
  chart: Array<{ startDate: string; endDate: string; label: string; total: number; done: number }>;
  currentStreak: number;
  bestStreak: number;
  weeklyHabitRate: { completed: number; possible: number; percent: number };
  monthlyHabitRate: { completed: number; possible: number; percent: number };
  loading: boolean;
  initialized: boolean;
  error: string | null;
  setPeriod: (period: GoalPeriod) => void;
  setOffset: (offset: number) => void;
  shift: (delta: number) => void;
  refresh: (threshold: number, today?: string) => void;
}

function anchorFor(period: GoalPeriod, offset: number, today: string): string {
  switch (period) {
    case 'weekly':
      return addDays(today, offset * 7);
    case 'monthly': {
      const start = getStartOfMonth(today);
      const date = new Date(`${start}T00:00:00`);
      date.setMonth(date.getMonth() + offset);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`;
    }
    case 'yearly': {
      const year = Number(today.slice(0, 4)) + offset;
      return `${year}-01-01`;
    }
  }
}

function rangeFor(period: GoalPeriod, anchor: string): PeriodRange {
  switch (period) {
    case 'weekly':
      return { startDate: getStartOfWeek(anchor), endDate: getEndOfWeek(anchor) };
    case 'monthly':
      return { startDate: getStartOfMonth(anchor), endDate: getEndOfMonth(anchor) };
    case 'yearly':
      return { startDate: getStartOfYear(anchor), endDate: getEndOfYear(anchor) };
  }
}

function buildPeriodState(
  period: GoalPeriod,
  offset: number,
  today: string,
  threshold: number,
): GoalPeriodState {
  const range = rangeFor(period, anchorFor(period, offset, today));
  const counts = getTaskCompletionSummaryForRange(period, range.startDate, range.endDate);
  const isFinished = range.endDate < today;
  const summary = calculateGoalStatus(counts.done, counts.total, threshold, isFinished);
  return { period, offset, range, summary, tasks: getTasksForRange(period, range.startDate, range.endDate) };
}

function emptyPeriodState(period: GoalPeriod): GoalPeriodState {
  const today = getToday();
  const range = rangeFor(period, anchorFor(period, 0, today));
  return {
    period,
    offset: 0,
    range,
    summary: calculateGoalStatus(0, 0, 80, false),
    tasks: [],
  };
}

export const useGoalsStore = create<GoalsStoreState>()((set, get) => ({
  offset: 0,
  weekly: emptyPeriodState('weekly'),
  monthly: emptyPeriodState('monthly'),
  yearly: emptyPeriodState('yearly'),
  chart: [],
  currentStreak: 0,
  bestStreak: 0,
  weeklyHabitRate: { completed: 0, possible: 0, percent: 0 },
  monthlyHabitRate: { completed: 0, possible: 0, percent: 0 },
  loading: false,
  initialized: false,
  error: null,

  setPeriod: _period => {
    set({ weekly: { ...get().weekly }, monthly: { ...get().monthly }, yearly: { ...get().yearly } });
    // Period is primarily a UI selection; data for all three cards is kept in sync.
  },

  setOffset: offset => {
    const today = getToday();
    const threshold = get().weekly.summary.achieved ? 80 : 80;
    set({
      offset,
      weekly: buildPeriodState('weekly', offset, today, threshold),
      monthly: buildPeriodState('monthly', offset, today, threshold),
      yearly: buildPeriodState('yearly', offset, today, threshold),
    });
  },

  shift: delta => get().setOffset(get().offset + delta),

  refresh: (threshold, today = getToday()) => {
    set({ loading: true, error: null });
    try {
      const offset = get().offset;
      const weekly = buildPeriodState('weekly', offset, today, threshold);
      const monthly = buildPeriodState('monthly', offset, today, threshold);
      const yearly = buildPeriodState('yearly', offset, today, threshold);

      const chart = Array.from({ length: 8 }, (_, index) => {
        const weeksAgo = 7 - index;
        const start = addDays(getStartOfWeek(today), -weeksAgo * 7);
        const end = addDays(start, 6);
        const counts = getTaskCompletionSummaryForRange('weekly', start, end);
        const label = new Date(`${start}T00:00:00`).toLocaleDateString(undefined, {
          day: 'numeric',
          month: 'short',
        });
        return { startDate: start, endDate: end, label, total: counts.total, done: counts.done };
      });

      const weeklyHabitRate = getHabitCompletionRateForRange(
        weekly.range.startDate,
        weekly.range.endDate,
        today,
      );
      const monthlyHabitRate = getHabitCompletionRateForRange(
        monthly.range.startDate,
        monthly.range.endDate,
        today,
      );

      set({
        weekly,
        monthly,
        yearly,
        chart,
        currentStreak: getOverallHabitStreak(today),
        bestStreak: getBestHabitStreak(),
        weeklyHabitRate,
        monthlyHabitRate,
        loading: false,
        initialized: true,
      });
    } catch (error) {
      set({
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to load goals',
        initialized: true,
      });
    }
  },
}));
