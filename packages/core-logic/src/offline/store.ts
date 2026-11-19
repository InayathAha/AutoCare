import type { ITask } from '../types';
import type { OfflineCommand, QueuedCommand, RejectedCommand } from './commands';

/**
 * Local storage needed for offline use. core-logic only depends on this interface;
 * the Android app implements it with SQLite (expo-sqlite), and tests use
 * {@link InMemoryOfflineStore}.
 */
export interface OfflineStore {
  /** The device's copy of all service tasks. */
  getTasks(): Promise<ITask[]>;
  getTask(taskId: string): Promise<ITask | null>;
  saveTask(task: ITask): Promise<void>;
  /** Replaces the whole local task list with a fresh copy from the backend. */
  replaceAllTasks(tasks: ITask[]): Promise<void>;

  /** Atomically saves the optimistic task and appends its command to the outbox. */
  recordLocalChange(employeeId: string, task: ITask, command: OfflineCommand, createdAt: string): Promise<void>;
  /** Outbox in the order the changes were made, optionally only one employee's. */
  pendingCommands(employeeId?: string): Promise<QueuedCommand[]>;
  removeCommand(id: number): Promise<void>;
  /** Moves a command from the outbox to the rejected list. */
  rejectCommand(command: QueuedCommand, reason: string, rejectedAt: string): Promise<void>;
  rejectedCommands(employeeId: string): Promise<RejectedCommand[]>;
  dismissRejected(id: number): Promise<void>;

  getLastSyncedAt(): Promise<string | null>;
  setLastSyncedAt(at: string): Promise<void>;
}

/** Simple in-memory OfflineStore, for tests and for clients without persistent storage. */
export class InMemoryOfflineStore implements OfflineStore {
  private tasks = new Map<string, ITask>();
  private outbox: QueuedCommand[] = [];
  private rejected: RejectedCommand[] = [];
  private nextId = 1;
  private lastSyncedAt: string | null = null;

  async getTasks(): Promise<ITask[]> {
    return [...this.tasks.values()];
  }

  async getTask(taskId: string): Promise<ITask | null> {
    return this.tasks.get(taskId) ?? null;
  }

  async saveTask(task: ITask): Promise<void> {
    this.tasks.set(task.taskId, task);
  }

  async replaceAllTasks(tasks: ITask[]): Promise<void> {
    this.tasks = new Map(tasks.map((t) => [t.taskId, t]));
  }

  async recordLocalChange(employeeId: string, task: ITask, command: OfflineCommand, createdAt: string): Promise<void> {
    this.tasks.set(task.taskId, task);
    this.outbox.push({ id: this.nextId++, employeeId, command, createdAt });
  }

  async pendingCommands(employeeId?: string): Promise<QueuedCommand[]> {
    return this.outbox.filter((c) => employeeId === undefined || c.employeeId === employeeId);
  }

  async removeCommand(id: number): Promise<void> {
    this.outbox = this.outbox.filter((c) => c.id !== id);
  }

  async rejectCommand(command: QueuedCommand, reason: string, rejectedAt: string): Promise<void> {
    await this.removeCommand(command.id);
    this.rejected.push({ ...command, reason, rejectedAt });
  }

  async rejectedCommands(employeeId: string): Promise<RejectedCommand[]> {
    return this.rejected.filter((c) => c.employeeId === employeeId);
  }

  async dismissRejected(id: number): Promise<void> {
    this.rejected = this.rejected.filter((c) => c.id !== id);
  }

  async getLastSyncedAt(): Promise<string | null> {
    return this.lastSyncedAt;
  }

  async setLastSyncedAt(at: string): Promise<void> {
    this.lastSyncedAt = at;
  }
}
