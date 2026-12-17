import type { Habit, HabitLog, Task } from './domain';

export const BACKUP_SCHEMA_VERSION = 1;

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  app: {
    name: string;
    version: string;
  };
  data: {
    tasks: Task[];
    habits: Habit[];
    habitLogs: HabitLog[];
    settings: Record<string, string>;
  };
}
