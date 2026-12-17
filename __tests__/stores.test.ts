import { act } from 'react-test-renderer';
import { useTaskStore } from '../src/store/useTaskStore';
import { useHabitStore } from '../src/store/useHabitStore';

jest.mock('../src/repositories/taskRepository', () => {
  let tasks: any[] = [];
  return {
    getActiveTasksByType: (type: string, today: string) =>
      tasks.filter(t => t.type === type && t.startDate <= today && t.endDate >= today),
    createTask: ({ title, type, today }: any) => {
      const task = {
        id: `task-${tasks.length + 1}`,
        title,
        type,
        startDate: today,
        endDate: today,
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
