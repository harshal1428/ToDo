import { create } from 'zustand';
import {
  countHistoryTasks,
  createTask,
  queryHistoryTasks,
} from '../repositories/taskRepository';
import {
  getActiveHabits,
  getHabitIdsCompletedOnDate,
  getHabitLogsForRange,
} from '../repositories/habitRepository';
import type { Task, TaskPeriod } from '../types/domain';
import { addDays, getStartOfWeek, getToday } from '../utils/date';
import {
  DEFAULT_HISTORY_FILTERS,
  buildHabitHeatmap,
  type HabitHeatmapDay,
  type HistoryFilters,
} from '../utils/history';

const PAGE_SIZE = 30;

interface HistoryStoreState {
  tasks: Task[];
  visibleTasks: Task[];
  total: number;
  page: number;
  filters: HistoryFilters;
  heatmap: HabitHeatmapDay[];
  selectedDay: HabitHeatmapDay | null;
  loading: boolean;
  initialized: boolean;
  error: string | null;
  setFilters: (filters: Partial<HistoryFilters>) => void;
  loadMore: () => void;
  refreshHistory: (today?: string) => void;
  copyToToday: (task: Task) => void;
  selectDay: (day: HabitHeatmapDay | null) => void;
}

function fetchPage(filters: HistoryFilters, page: number, today: string): Task[] {
  return queryHistoryTasks({
    today,
    type: filters.type,
    status: filters.status,
    search: filters.search,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  });
}

function loadHeatmap(today: string) {
  const activeHabits = getActiveHabits();
  const firstDay = addDays(getStartOfWeek(today), -11 * 7);
  const logs = getHabitLogsForRange(firstDay, today);
  const heatmap = buildHabitHeatmap(
    today,
    activeHabits.map(h => h.id),
    logs,
  );

  // Completion names for all days (logs may include archived habit ids; filter to active).
  const activeIds = new Set(activeHabits.map(h => h.id));
  const byDate = new Map(heatmap.map(day => [day.date, day]));
  for (const day of heatmap) {
    const ids = getHabitIdsCompletedOnDate(day.date).filter(id => activeIds.has(id));
    byDate.set(day.date, { ...day, completedHabitIds: ids });
  }

  return heatmap.map(day => byDate.get(day.date) ?? day);
}

export const useHistoryStore = create<HistoryStoreState>((set, get) => ({
  tasks: [],
  visibleTasks: [],
  total: 0,
  page: 0,
  filters: DEFAULT_HISTORY_FILTERS,
  heatmap: [],
  selectedDay: null,
  loading: false,
  initialized: false,
  error: null,

  setFilters: filters => {
    set(state => ({ filters: { ...state.filters, ...filters }, page: 0 }));
    get().refreshHistory();
  },

  loadMore: () => {
    const { visibleTasks, tasks, page, filters } = get();
    if (visibleTasks.length < tasks.length) {
      set({ visibleTasks: tasks.slice(0, visibleTasks.length + PAGE_SIZE) });
      return;
    }
    const today = getToday();
    const nextPage = page + 1;
    try {
      const next = fetchPage(filters, nextPage, today);
      set(state => ({
        page: nextPage,
        tasks: [...state.tasks, ...next],
        visibleTasks: [...state.visibleTasks, ...next],
      }));
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to load more history',
      });
    }
  },

  refreshHistory: (today = getToday()) => {
    set({ loading: true, error: null });
    try {
      const filters = get().filters;
      const firstPage = fetchPage(filters, 0, today);
      const total = countHistoryTasks({ ...filters, today });
      const heatmap = loadHeatmap(today);
      set({
        tasks: firstPage,
        visibleTasks: firstPage,
        total,
        page: 0,
        heatmap,
        selectedDay: null,
        loading: false,
        initialized: true,
      });
    } catch (error) {
      set({
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to load history',
        initialized: true,
      });
    }
  },

  copyToToday: (task: Task) => {
    createTask({ title: task.title, type: task.type as TaskPeriod });
    get().refreshHistory();
  },

  selectDay: day => set({ selectedDay: day }),
}));
