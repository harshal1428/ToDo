import { open, type DB, type QueryResult, type Scalar } from '@op-engineering/op-sqlite';
import { refreshWidget } from '../native/widgetRefresh';

const DB_NAME = 'todo.db';

let db: DB | null = null;
let suppressWidgetRefresh = 0;

export interface SqlRow {
  [key: string]: Scalar;
}

/** True when the SQLite connection has been opened. */
export function isDatabaseOpen(): boolean {
  return db !== null;
}

/** Returns the active DB or throws a clear error. */
export function getDatabase(): DB {
  if (!db) {
    throw new Error('Database is not initialized. Call initDatabase() first.');
  }
  return db;
}

/**
 * Opens the database (idempotent) and runs pending migrations.
 * This is the only place that should call op-sqlite's `open()`.
 */
export function initDatabase(): DB {
  if (db) {
    return db;
  }

  db = open({ name: DB_NAME });

  // Improve concurrency/durability defaults for a local-only app.
  executeSync('PRAGMA journal_mode = WAL;');
  executeSync('PRAGMA foreign_keys = ON;');
  executeSync('PRAGMA busy_timeout = 5000;');

  runMigrations(getDatabase());
  return db;
}

/** Closes the database connection. Safe to call when not open. */
export function closeDatabase(): void {
  if (!db) {
    return;
  }
  db.close();
  db = null;
}

/** Drops and recreates the in-memory/empty handle state for tests. */
export function resetDatabaseForTests(): void {
  db = null;
}

/**
 * Allows tests to inject a fake DB. Not used by production code.
 */
export function setDatabaseForTests(testDb: DB | null): void {
  db = testDb;
}

/**
 * Normalizes op-sqlite result rows. op-sqlite 19.x returns `rows` as an array
 * of objects, but we defensively support legacy `{ rows: { _array: [] } }`
 * and raw-row shapes.
 */
export function normalizeRows<T>(result: unknown): T[] {
  if (!result || typeof result !== 'object') {
    return [];
  }

  const maybeResult = result as {
    rows?: unknown;
    rawRows?: unknown;
    columnNames?: unknown;
  };

  if (Array.isArray(maybeResult.rows)) {
    return maybeResult.rows as T[];
  }

  if (
    maybeResult.rows &&
    typeof maybeResult.rows === 'object' &&
    Array.isArray((maybeResult.rows as { _array?: unknown })._array)
  ) {
    return (maybeResult.rows as { _array: T[] })._array;
  }

  if (Array.isArray(maybeResult.rawRows) && Array.isArray(maybeResult.columnNames)) {
    const columns = maybeResult.columnNames as string[];
    return (maybeResult.rawRows as Scalar[][]).map(rawRow => {
      const row: Record<string, Scalar> = {};
      columns.forEach((column, index) => {
        row[column] = rawRow[index] ?? null;
      });
      return row as T;
    });
  }

  return [];
}

function normalizeResult(result: QueryResult): QueryResult {
  return {
    ...result,
    rows: normalizeRows(result),
  };
}

function isWriteStatement(query: string): boolean {
  return /^\s*(insert|update|delete|replace)\b/i.test(query);
}

function requestWidgetRefresh(): void {
  if (suppressWidgetRefresh === 0) {
    refreshWidget();
  }
}

export function executeSync(query: string, params: Scalar[] = []): QueryResult {
  const result = getDatabase().executeSync(query, params);
  const normalized = normalizeResult(result);

  if (isWriteStatement(query)) {
    requestWidgetRefresh();
  }
  return normalized;
}

export async function executeAsync(
  query: string,
  params: Scalar[] = [],
): Promise<QueryResult> {
  const result = await getDatabase().execute(query, params);
  return normalizeResult(result);
}

export function queryAll<T>(query: string, params: Scalar[] = []): T[] {
  return normalizeRows<T>(executeSync(query, params));
}

export function queryOne<T>(query: string, params: Scalar[] = []): T | undefined {
  const rows = queryAll<T>(query, params);
  return rows[0];
}

export function executeBatch(commands: Array<[string, Scalar[]?]>): void {
  // Use sync execution inside an explicit transaction for deterministic startup
  // migrations and simple local writes.
  const database = getDatabase();
  suppressWidgetRefresh += 1;
  try {
    database.executeSync('BEGIN TRANSACTION;');
    for (const [query, params] of commands) {
      if (params && params.length > 0) {
        database.executeSync(query, params);
      } else {
        database.executeSync(query);
      }
    }
    database.executeSync('COMMIT;');
  } catch (error) {
    try {
      database.executeSync('ROLLBACK;');
    } catch {
      // Keep original error; rollback failure would mask it.
    }
    throw error;
  } finally {
    suppressWidgetRefresh -= 1;
  }
  requestWidgetRefresh();
}

export function runInTransaction(work: () => void): void {
  const database = getDatabase();
  suppressWidgetRefresh += 1;
  try {
    database.executeSync('BEGIN TRANSACTION;');
    work();
    database.executeSync('COMMIT;');
  } catch (error) {
    try {
      database.executeSync('ROLLBACK;');
    } catch {
      // Keep original error.
    }
    throw error;
  } finally {
    suppressWidgetRefresh -= 1;
  }
  requestWidgetRefresh();
}

function getUserVersion(database: DB): number {
  const result = database.executeSync('PRAGMA user_version;');
  const rows = normalizeRows<{ user_version?: number | string }>(result);
  const value = rows[0]?.user_version;
  const version = typeof value === 'string' ? Number(value) : value;
  return Number.isFinite(version) ? Number(version) : 0;
}

function setUserVersion(database: DB, version: number): void {
  database.executeSync(`PRAGMA user_version = ${version};`);
}

function runMigrations(database: DB): void {
  const currentVersion = getUserVersion(database);

  if (currentVersion < 1) {
    database.executeSync('BEGIN TRANSACTION;');
    try {
      database.executeSync(`
        CREATE TABLE IF NOT EXISTS tasks (
          id TEXT PRIMARY KEY NOT NULL,
          title TEXT NOT NULL,
          type TEXT NOT NULL CHECK (type IN ('daily', 'weekly', 'monthly', 'yearly')),
          start_date TEXT NOT NULL,
          end_date TEXT NOT NULL,
          done_at TEXT NULL,
          created_at TEXT NOT NULL
        );
      `);

      database.executeSync(`
        CREATE TABLE IF NOT EXISTS habits (
          id TEXT PRIMARY KEY NOT NULL,
          title TEXT NOT NULL,
          active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
          created_at TEXT NOT NULL
        );
      `);

      database.executeSync(`
        CREATE TABLE IF NOT EXISTS habit_logs (
          habit_id TEXT NOT NULL,
          date TEXT NOT NULL,
          PRIMARY KEY (habit_id, date),
          FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
        );
      `);

      database.executeSync(`
        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );
      `);

      database.executeSync(
        'CREATE INDEX IF NOT EXISTS idx_tasks_end_date ON tasks(end_date);',
      );
      database.executeSync(
        'CREATE INDEX IF NOT EXISTS idx_tasks_start_end ON tasks(start_date, end_date);',
      );
      database.executeSync(
        'CREATE INDEX IF NOT EXISTS idx_tasks_type_end ON tasks(type, end_date);',
      );
      database.executeSync(
        'CREATE INDEX IF NOT EXISTS idx_habit_logs_date ON habit_logs(date);',
      );
      database.executeSync(
        'CREATE INDEX IF NOT EXISTS idx_habits_active ON habits(active);',
      );

      // Default settings (insert only when missing).
      database.executeSync(
        `INSERT OR IGNORE INTO settings (key, value) VALUES ('goal_threshold', '80');`,
      );
      database.executeSync(
        `INSERT OR IGNORE INTO settings (key, value) VALUES ('theme_mode', 'system');`,
      );

      setUserVersion(database, 1);
      database.executeSync('COMMIT;');
    } catch (error) {
      try {
        database.executeSync('ROLLBACK;');
      } catch {
        // Keep original error.
      }
      throw error;
    }
  }

  // Future migrations go here: if (currentVersion < 2) { ... }
}
