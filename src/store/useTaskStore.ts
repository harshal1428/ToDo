import { create } from 'zustand';
import type { Task, TaskPeriod } from '../types/domain';
import {
  createTask as repoCreateTask,
  deleteTask as repoDeleteTask,
  getActiveTasksByType,
  restoreTask,
  toggleTaskDone,
  updateTask as repoUpdateTask,
} from '../repositories/taskRepository';
import { getToday } from '../utils/date';

const PERIODS: TaskPeriod[] = ['daily', 'weekly', 'monthly', 'yearly'];

type TasksByPeriod = Record<TaskPeriod, Task[]>;

function emptyTasks(): TasksByPeriod {
  return { daily: [], weekly: [], monthly: [], yearly: [] };
}

function loadAllActive(today: string): TasksByPeriod {
  return {
    daily: getActiveTasksByType('daily', today),
    weekly: getActiveTasksByType('weekly', today),
    monthly: getActiveTasksByType('monthly', today),
    yearly: getActiveTasksByType('yearly', today),
  };
}

interface TaskStoreState {
  selectedPeriod: TaskPeriod;
  tasksByPeriod: TasksByPeriod;
  loading: boolean;
  initialized: boolean;
  error: string | null;
  lastDeleted: Task | null;
  loadTasks: (today?: string) => void;
  setSelectedPeriod: (period: TaskPeriod) => void;
  addTask: (title: string, type: TaskPeriod, today?: string) => Task;
  updateTask: (id: string, title: string, type: TaskPeriod, today?: string) => Task | undefined;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  undoDelete: () => void;
  clearLastDeleted: () => void;
}

export const useTaskStore = create<TaskStoreState>()((set, get) => ({
  selectedPeriod: 'daily',
  tasksByPeriod: emptyTasks(),
  loading: false,
  initialized: false,
  error: null,
  lastDeleted: null,

  loadTasks: (today = getToday()) => {
    set({ loading: true, error: null });
    try {
      const tasksByPeriod = loadAllActive(today);
      set({ tasksByPeriod, loading: false, initialized: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load tasks';
      set({ loading: false, error: message, initialized: true });
    }
  },

  setSelectedPeriod: selectedPeriod => set({ selectedPeriod }),

  addTask: (title, type, today = getToday()) => {
    const task = repoCreateTask({ title, type, today });
    set(state => ({
      tasksByPeriod: {
        ...state.tasksByPeriod,
        [type]: [task, ...state.tasksByPeriod[type]],
      },
      error: null,
    }));
    return task;
  },

  updateTask: (id, title, type, today = getToday()) => {
    const updated = repoUpdateTask({ id, title, type, today });
    if (!updated) {
      return undefined;
    }
    // Period may have changed; safest to reload all buckets.
    set({ tasksByPeriod: loadAllActive(today), error: null });
    return updated;
  },

  toggleTask: id => {
    const updated = toggleTaskDone(id);
    if (!updated) {
      return;
    }
    set(state => {
      const next = { ...state.tasksByPeriod };
      for (const period of PERIODS) {
        next[period] = next[period].map(task => (task.id === id ? updated : task));
      }
      return { tasksByPeriod: next };
    });
  },

  deleteTask: id => {
    const state = get();
    let found: Task | null = null;
    for (const period of PERIODS) {
      const match = state.tasksByPeriod[period].find(task => task.id === id);
      if (match) {
        found = match;
        break;
      }
    }
    if (!found) {
      return;
    }
    repoDeleteTask(id);
    set(current => {
      const next = { ...current.tasksByPeriod };
      for (const period of PERIODS) {
        next[period] = next[period].filter(task => task.id !== id);
      }
      return { tasksByPeriod: next, lastDeleted: found };
    });
  },

  undoDelete: () => {
    const { lastDeleted } = get();
    if (!lastDeleted) {
      return;
    }
    restoreTask(lastDeleted);
    set(state => {
      const next = { ...state.tasksByPeriod };
      const exists = next[lastDeleted.type].some(task => task.id === lastDeleted.id);
      if (!exists) {
        next[lastDeleted.type] = [lastDeleted, ...next[lastDeleted.type]];
      }
      return { tasksByPeriod: next, lastDeleted: null };
    });
  },

  clearLastDeleted: () => set({ lastDeleted: null }),
}));

export const selectTasksForPeriod = (state: TaskStoreState, period: TaskPeriod) =>
  state.tasksByPeriod[period];

export const selectActivePeriodTasks = (state: TaskStoreState) =>
  state.tasksByPeriod[state.selectedPeriod];
