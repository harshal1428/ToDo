import type { TaskPeriod } from '../utils/date';

export type { TaskPeriod };

export interface Task {
  id: string;
  title: string;
  type: TaskPeriod;
  startDate: string;
  endDate: string;
  doneAt: string | null;
  createdAt: string;
}

export interface TaskRow {
  id: string;
  title: string;
  type: TaskPeriod;
  start_date: string;
  end_date: string;
  done_at: string | null;
  created_at: string;
}

export interface Habit {
  id: string;
  title: string;
  active: boolean;
  createdAt: string;
}

export interface HabitRow {
  id: string;
  title: string;
  active: number;
  created_at: string;
}

export interface HabitLog {
  habitId: string;
  date: string;
}

export interface HabitLogRow {
  habit_id: string;
  date: string;
}

export interface GoalSummary {
  period: TaskPeriod;
  startDate: string;
  endDate: string;
  label: string;
  total: number;
  done: number;
  percent: number;
  achieved: boolean;
}

export interface HabitStreak {
  currentStreak: number;
  bestStreak: number;
}

export type SettingsKey =
  | 'theme_mode'
  | 'goal_threshold'
  | 'schema_note';
