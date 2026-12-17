import { act } from 'react-test-renderer';
import { useTaskStore } from '../src/store/useTaskStore';
import { useHabitStore } from '../src/store/useHabitStore';
import { useHistoryStore } from '../src/store/useHistoryStore';
import { getToday } from '../src/utils/date';

jest.mock('../src/repositories/taskRepository', () => {
  let tasks: any[] = [];
  return {
    getActiveTasksByType: (type: string, today: string) =>
      tasks.filter(t => t.type === type && t.startDate <= today && t.endDate >= today),
    createTask: ({ title, type, today }: any) => {
      const effectiveToday = today ?? new Date().toISOString().slice(0, 10);
      const task = {
        id: `task-${tasks.length + 1}`,
        title,
        type,
        startDate: effectiveToday,
        endDate: effectiveToday,
        doneAt: null,
        createdAt: '2026-03-05T00:00:00.000Z',
      };
      tasks.push(task);
      return task;
    },
    updateTask: ({ id, title, type, today }: any) => {
      const task = tasks.find(t => t.id === id);
      if (!task) return undefined;
      task.title = title;
      task.type = type;
      task.startDate = today;
      task.endDate = today;
      return { ...task };
    },
    toggleTaskDone: (id: string) => {
      const task = tasks.find(t => t.id === id);
      if (!task) return undefined;
      task.doneAt = task.doneAt ? null : '2026-03-05T10:00:00.000Z';
      return { ...task };
    },
    deleteTask: (id: string) => {
      tasks = tasks.filter(t => t.id !== id);
    },
    restoreTask: (task: any) => {
      tasks.push({ ...task });
    },
    queryHistoryTasks: ({ today, type, status, search, limit = 30, offset = 0 }: any = {}) => {
      let rows = tasks.filter(t => t.endDate < (today ?? '2099-12-31'));
      if (type && type !== 'all') rows = rows.filter(t => t.type === type);
      if (status === 'done') rows = rows.filter(t => t.doneAt !== null);
      if (status === 'missed') rows = rows.filter(t => t.doneAt === null);
      if (search) {
        const needle = String(search).toLowerCase();
        rows = rows.filter(t => t.title.toLowerCase().includes(needle));
      }
      return rows.slice(offset, offset + limit);
    },
    countHistoryTasks: ({ today, type, status, search }: any = {}) => {
      let rows = tasks.filter(t => t.endDate < (today ?? '2099-12-31'));
      if (type && type !== 'all') rows = rows.filter(t => t.type === type);
      if (status === 'done') rows = rows.filter(t => t.doneAt !== null);
      if (status === 'missed') rows = rows.filter(t => t.doneAt === null);
      if (search) {
        const needle = String(search).toLowerCase();
        rows = rows.filter(t => t.title.toLowerCase().includes(needle));
      }
      return rows.length;
    },
    __reset: () => {
      tasks = [];
    },
    __getTasks: () => tasks,
  };
});

jest.mock('../src/repositories/habitRepository', () => {
  let habits: any[] = [];
  let logs: any[] = [];
  return {
    getActiveHabits: () => habits.filter(h => h.active),
    getHabitCompletionMap: (date: string) => {
      const map: Record<string, boolean> = {};
      for (const log of logs) {
        if (log.date === date) map[log.habitId] = true;
      }
      return map;
    },
    createHabit: (title: string) => {
      const habit = { id: `habit-${habits.length + 1}`, title, active: true, createdAt: '2026-03-05T00:00:00.000Z' };
      habits.push(habit);
      return habit;
    },
    renameHabit: (id: string, title: string) => {
      const habit = habits.find(h => h.id === id);
      if (!habit) return undefined;
      habit.title = title;
      return { ...habit };
    },
    archiveHabit: (id: string) => {
      const habit = habits.find(h => h.id === id);
      if (habit) habit.active = false;
    },
    restoreHabit: (id: string) => {
      const habit = habits.find(h => h.id === id);
      if (habit) habit.active = true;
    },
    toggleHabitCompletion: (habitId: string, date: string) => {
      const idx = logs.findIndex(l => l.habitId === habitId && l.date === date);
      if (idx >= 0) {
        logs.splice(idx, 1);
        return false;
      }
      logs.push({ habitId, date });
      return true;
    },
    getHabitLogsForRange: (startDate: string, endDate: string) =>
      logs.filter(l => l.date >= startDate && l.date <= endDate),
    getHabitIdsCompletedOnDate: (date: string) =>
      logs.filter(l => l.date === date).map(l => l.habitId),
    __reset: () => {
      habits = [];
      logs = [];
    },
    __getLogs: () => logs,
  };
});

const taskRepo = require('../src/repositories/taskRepository');
const habitRepo = require('../src/repositories/habitRepository');

describe('useTaskStore', () => {
  beforeEach(() => {
    taskRepo.__reset();
    useTaskStore.setState({
      selectedPeriod: 'daily',
      tasksByPeriod: { daily: [], weekly: [], monthly: [], yearly: [] },
      loading: false,
      initialized: false,
      error: null,
      lastDeleted: null,
    });
  });

  test('loads, adds, toggles, deletes and undoes tasks', () => {
    act(() => {
      useTaskStore.getState().addTask('Buy milk', 'daily', '2026-03-05');
    });

    let state = useTaskStore.getState();
    expect(state.tasksByPeriod.daily).toHaveLength(1);
    expect(state.tasksByPeriod.daily[0].title).toBe('Buy milk');

    act(() => {
      useTaskStore.getState().toggleTask(state.tasksByPeriod.daily[0].id);
    });
    state = useTaskStore.getState();
    expect(state.tasksByPeriod.daily[0].doneAt).toBe('2026-03-05T10:00:00.000Z');

    const id = state.tasksByPeriod.daily[0].id;
    act(() => {
      useTaskStore.getState().deleteTask(id);
    });
    state = useTaskStore.getState();
    expect(state.tasksByPeriod.daily).toHaveLength(0);
    expect(state.lastDeleted?.title).toBe('Buy milk');

    act(() => {
      useTaskStore.getState().undoDelete();
    });
    state = useTaskStore.getState();
    expect(state.tasksByPeriod.daily).toHaveLength(1);
    expect(state.lastDeleted).toBeNull();
  });

  test('loads active tasks for all periods from repository', () => {
    act(() => {
      useTaskStore.getState().addTask('Daily', 'daily', '2026-03-05');
      useTaskStore.getState().addTask('Weekly', 'weekly', '2026-03-05');
    });

    // simulate fresh load
    act(() => {
      useTaskStore.setState({
        tasksByPeriod: { daily: [], weekly: [], monthly: [], yearly: [] },
        initialized: false,
      });
      useTaskStore.getState().loadTasks('2026-03-05');
    });

    const state = useTaskStore.getState();
    expect(state.initialized).toBe(true);
    expect(state.tasksByPeriod.daily.map((t: any) => t.title)).toContain('Daily');
    expect(state.tasksByPeriod.weekly.map((t: any) => t.title)).toContain('Weekly');
  });
});

describe('useHistoryStore', () => {
  beforeEach(() => {
    taskRepo.__reset();
    habitRepo.__reset();
    useHistoryStore.setState({
      tasks: [],
      visibleTasks: [],
      total: 0,
      page: 0,
      filters: { type: 'all', status: 'all', search: '' },
      heatmap: [],
      selectedDay: null,
      loading: false,
      initialized: false,
      error: null,
    });
  });

  test('refreshes history with filters, pagination and heatmap', () => {
    const allTasks = taskRepo.__getTasks();
    allTasks.push(
      {
        id: 'old1', title: 'Old daily', type: 'daily', startDate: '2026-03-04', endDate: '2026-03-04',
        doneAt: '2026-03-04T10:00:00.000Z', createdAt: '2026-03-04T09:00:00.000Z',
      },
      {
        id: 'old2', title: 'Old weekly', type: 'weekly', startDate: '2026-03-02', endDate: '2026-03-08',
        doneAt: null, createdAt: '2026-03-03T09:00:00.000Z',
      },
    );

    act(() => {
      useHistoryStore.getState().refreshHistory('2026-03-11');
    });
    let state = useHistoryStore.getState();
    expect(state.total).toBe(2);
    expect(state.visibleTasks).toHaveLength(2);
    expect(state.heatmap).toHaveLength(84); // 12 weeks

    act(() => {
      useHistoryStore.getState().setFilters({ status: 'done' });
    });
    state = useHistoryStore.getState();
    expect(state.total).toBe(1);
    expect(state.visibleTasks[0].title).toBe('Old daily');

    act(() => {
      useHistoryStore.getState().setFilters({ status: 'all', search: 'week' });
    });
    state = useHistoryStore.getState();
    expect(state.visibleTasks.map((t: any) => t.title)).toEqual(['Old weekly']);
  });

  test('copyToToday creates a fresh active task of the same type', () => {
    const oldTask = {
      id: 'old', title: 'Old task', type: 'daily' as const, startDate: '2026-03-04', endDate: '2026-03-04',
      doneAt: null, createdAt: '2026-03-04T09:00:00.000Z',
    };
    act(() => {
      useTaskStore.setState({ tasksByPeriod: { daily: [], weekly: [], monthly: [], yearly: [] }, initialized: false });
      useTaskStore.getState().addTask('Before', 'daily', '2026-03-11');
      useHistoryStore.setState({ filters: { type: 'all', status: 'all', search: '' } });
      useHistoryStore.getState().copyToToday(oldTask);
    });

    expect(taskRepo.__getTasks().some((t: any) => t.title === 'Old task' && t.endDate === getToday())).toBe(true);
  });
});

describe('useHabitStore', () => {
  beforeEach(() => {
    habitRepo.__reset();
    useHabitStore.setState({
      habits: [],
      completions: {},
      today: '2026-03-05',
      loading: false,
      initialized: false,
      error: null,
      lastArchived: null,
    });
  });

  test('adds, toggles, archives and undoes habits while keeping logs', () => {
    act(() => {
      useHabitStore.getState().addHabit('Read');
    });

    let state = useHabitStore.getState();
    expect(state.habits).toHaveLength(1);
    const habitId = state.habits[0].id;

    act(() => {
      useHabitStore.getState().toggleHabit(habitId, '2026-03-05');
    });
    state = useHabitStore.getState();
    expect(state.completions[habitId]).toBe(true);
    expect(habitRepo.__getLogs()).toHaveLength(1);

    act(() => {
      useHabitStore.getState().archiveHabit(habitId);
    });
    state = useHabitStore.getState();
    expect(state.habits).toHaveLength(0);
    expect(state.lastArchived?.title).toBe('Read');
    // logs still exist (soft delete)
    expect(habitRepo.__getLogs()).toHaveLength(1);

    act(() => {
      useHabitStore.getState().undoArchive();
    });
    state = useHabitStore.getState();
    expect(state.habits).toHaveLength(1);
    expect(habitRepo.__getLogs()).toHaveLength(1);
  });
});
