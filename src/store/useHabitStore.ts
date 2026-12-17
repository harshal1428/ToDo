import { create } from 'zustand';
import type { Habit } from '../types/domain';
import {
  archiveHabit as repoArchiveHabit,
  createHabit as repoCreateHabit,
  getActiveHabits,
  getHabitCompletionMap,
  getOverallHabitStreak,
  renameHabit as repoRenameHabit,
  restoreHabit,
  toggleHabitCompletion,
} from '../repositories/habitRepository';
import { getToday } from '../utils/date';

interface HabitStoreState {
  habits: Habit[];
  /** Completion status for the current "today" date, keyed by habit id. */
  completions: Record<string, boolean>;
  today: string;
  streak: number;
  loading: boolean;
  initialized: boolean;
  error: string | null;
  lastArchived: Habit | null;
  loadHabits: (today?: string) => void;
  addHabit: (title: string) => Habit;
  renameHabit: (id: string, title: string) => void;
  archiveHabit: (id: string) => void;
  undoArchive: () => void;
  clearLastArchived: () => void;
  toggleHabit: (habitId: string, today?: string) => void;
}

export const useHabitStore = create<HabitStoreState>()((set, get) => ({
  habits: [],
  completions: {},
  today: getToday(),
  streak: 0,
  loading: false,
  initialized: false,
  error: null,
  lastArchived: null,

  loadHabits: (today = getToday()) => {
    set({ loading: true, error: null });
    try {
      const habits = getActiveHabits();
      const completions = getHabitCompletionMap(today);
      const streak = getOverallHabitStreak(today);
      set({ habits, completions, today, streak, loading: false, initialized: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load habits';
      set({ loading: false, error: message, initialized: true, today });
    }
  },

  addHabit: title => {
    const habit = repoCreateHabit(title);
    set(state => ({
      habits: [...state.habits, habit],
      error: null,
    }));
    return habit;
  },

  renameHabit: (id, title) => {
    const updated = repoRenameHabit(id, title);
    if (!updated) {
      return;
    }
    set(state => ({
      habits: state.habits.map(habit => (habit.id === id ? updated : habit)),
      error: null,
    }));
  },

  archiveHabit: id => {
    const habit = get().habits.find(h => h.id === id) ?? null;
    repoArchiveHabit(id);
    set(state => {
      const completions = { ...state.completions };
      delete completions[id];
      return {
        habits: state.habits.filter(h => h.id !== id),
        completions,
        lastArchived: habit,
      };
    });
  },

  undoArchive: () => {
    const { lastArchived, today } = get();
    if (!lastArchived) {
      return;
    }
    restoreHabit(lastArchived.id);
    set(state => ({
      habits: [...state.habits, { ...lastArchived, active: true }].sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt),
      ),
      completions: {
        ...state.completions,
        [lastArchived.id]: Boolean(state.completions[lastArchived.id]),
      },
      lastArchived: null,
    }));
    // Reload to get authoritative completion state for today.
    get().loadHabits(today);
  },

  clearLastArchived: () => set({ lastArchived: null }),

  toggleHabit: (habitId, today = getToday()) => {
    const completed = toggleHabitCompletion(habitId, today);
    set(state => ({
      today,
      completions: {
        ...state.completions,
        [habitId]: completed,
      },
    }));
    // Refresh streak after toggles.
    try {
      const streak = getOverallHabitStreak(today);
      set({ streak });
    } catch {
      // Keep previous streak value.
    }
  },
}));
