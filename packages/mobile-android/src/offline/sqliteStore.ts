import * as SQLite from "expo-sqlite"
import type {
  ITask,
  OfflineCommand,
  OfflineStore,
  QueuedCommand,
  RejectedCommand,
} from "@autocare/core-logic"

/**
 * On-device storage for offline use (expo-sqlite). Implements core-logic's OfflineStore,
 * so all sync rules live in the shared OfflineSync class and this file only stores data.
 *
 * Tables:
 *   tasks    - the device's copy of every service task (JSON per row)
 *   outbox   - changes made on the device, waiting to be sent, in order
 *   rejected - changes the backend refused, kept so the user can see them
 *   meta     - small key/value settings (last sync time)
 */
const SCHEMA_VERSION = 1

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null

function database(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync("autocare-offline.db")
      await db.execAsync("PRAGMA journal_mode = WAL")
      const row = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version")
      if ((row?.user_version ?? 0) < SCHEMA_VERSION) {
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS tasks (
            task_id TEXT PRIMARY KEY NOT NULL,
            data    TEXT NOT NULL
          );
          CREATE TABLE IF NOT EXISTS outbox (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            employee_id TEXT NOT NULL,
            command     TEXT NOT NULL,
            created_at  TEXT NOT NULL
          );
          CREATE TABLE IF NOT EXISTS rejected (
            id          INTEGER PRIMARY KEY NOT NULL,
            employee_id TEXT NOT NULL,
            command     TEXT NOT NULL,
            created_at  TEXT NOT NULL,
            reason      TEXT NOT NULL,
            rejected_at TEXT NOT NULL
          );
          CREATE TABLE IF NOT EXISTS meta (
            key   TEXT PRIMARY KEY NOT NULL,
            value TEXT NOT NULL
          );
          PRAGMA user_version = ${SCHEMA_VERSION};
        `)
      }
      return db
    })()
  }
  return dbPromise
}

interface OutboxRow {
  id: number
  employee_id: string
  command: string
  created_at: string
}

interface RejectedRow extends OutboxRow {
  reason: string
  rejected_at: string
}

function toQueued(row: OutboxRow): QueuedCommand {
  return {
    id: row.id,
    employeeId: row.employee_id,
    command: JSON.parse(row.command) as OfflineCommand,
    createdAt: row.created_at,
  }
}

export class SqliteOfflineStore implements OfflineStore {
  async getTasks(): Promise<ITask[]> {
    const db = await database()
    const rows = await db.getAllAsync<{ data: string }>("SELECT data FROM tasks")
    return rows.map((row) => JSON.parse(row.data) as ITask)
  }

  async getTask(taskId: string): Promise<ITask | null> {
    const db = await database()
    const row = await db.getFirstAsync<{ data: string }>("SELECT data FROM tasks WHERE task_id = ?", taskId)
    return row ? (JSON.parse(row.data) as ITask) : null
  }

  async saveTask(task: ITask): Promise<void> {
    const db = await database()
    await db.runAsync(
      "INSERT OR REPLACE INTO tasks (task_id, data) VALUES (?, ?)",
      task.taskId,
      JSON.stringify(task),
    )
  }

  async replaceAllTasks(tasks: ITask[]): Promise<void> {
    const db = await database()
    await db.withTransactionAsync(async () => {
      await db.runAsync("DELETE FROM tasks")
      for (const task of tasks) {
        await db.runAsync("INSERT INTO tasks (task_id, data) VALUES (?, ?)", task.taskId, JSON.stringify(task))
      }
    })
  }

  async recordLocalChange(employeeId: string, task: ITask, command: OfflineCommand, createdAt: string): Promise<void> {
    const db = await database()
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        "INSERT OR REPLACE INTO tasks (task_id, data) VALUES (?, ?)",
        task.taskId,
        JSON.stringify(task),
      )
      await db.runAsync(
        "INSERT INTO outbox (employee_id, command, created_at) VALUES (?, ?, ?)",
        employeeId,
        JSON.stringify(command),
        createdAt,
      )
    })
  }

  async pendingCommands(employeeId?: string): Promise<QueuedCommand[]> {
    const db = await database()
    const rows =
      employeeId === undefined
        ? await db.getAllAsync<OutboxRow>("SELECT * FROM outbox ORDER BY id")
        : await db.getAllAsync<OutboxRow>("SELECT * FROM outbox WHERE employee_id = ? ORDER BY id", employeeId)
    return rows.map(toQueued)
  }

  async removeCommand(id: number): Promise<void> {
    const db = await database()
    await db.runAsync("DELETE FROM outbox WHERE id = ?", id)
  }

  async rejectCommand(command: QueuedCommand, reason: string, rejectedAt: string): Promise<void> {
    const db = await database()
    await db.withTransactionAsync(async () => {
      await db.runAsync("DELETE FROM outbox WHERE id = ?", command.id)
      await db.runAsync(
        "INSERT OR REPLACE INTO rejected (id, employee_id, command, created_at, reason, rejected_at) VALUES (?, ?, ?, ?, ?, ?)",
        command.id,
        command.employeeId,
        JSON.stringify(command.command),
        command.createdAt,
        reason,
        rejectedAt,
      )
    })
  }

  async rejectedCommands(employeeId: string): Promise<RejectedCommand[]> {
    const db = await database()
    const rows = await db.getAllAsync<RejectedRow>(
      "SELECT * FROM rejected WHERE employee_id = ? ORDER BY id",
      employeeId,
    )
    return rows.map((row) => ({ ...toQueued(row), reason: row.reason, rejectedAt: row.rejected_at }))
  }

  async dismissRejected(id: number): Promise<void> {
    const db = await database()
    await db.runAsync("DELETE FROM rejected WHERE id = ?", id)
  }

  async getLastSyncedAt(): Promise<string | null> {
    const db = await database()
    const row = await db.getFirstAsync<{ value: string }>("SELECT value FROM meta WHERE key = 'lastSyncedAt'")
    return row?.value ?? null
  }

  async setLastSyncedAt(at: string): Promise<void> {
    const db = await database()
    await db.runAsync("INSERT OR REPLACE INTO meta (key, value) VALUES ('lastSyncedAt', ?)", at)
  }
}
