import { ApiErrorResponse, authApi, tasksApi } from '../api';
import { errorMessage, isUnauthenticated, isUnreachable } from '../state/session';
import type { ITask, TaskStatus } from '../types';
import {
  applyCommandLocally,
  sendCommand,
  targetStatus,
  type OfflineCommand,
  type QueuedCommand,
  type RejectedCommand,
} from './commands';
import type { OfflineStore } from './store';
import { TASK_STATUS_FLOW } from './taskTransitions';

export type SyncResult =
  /** Every queued change was sent (or rejected) and the local copy was refreshed. */
  | { state: 'synced'; sent: number; rejected: number; at: string }
  /** The backend could not be reached; queued changes stay queued. */
  | { state: 'offline'; sent: number; rejected: number }
  /** No valid backend session for this employee; sign in online to continue syncing. */
  | { state: 'unauthenticated'; sent: number; rejected: number }
  /** The backend failed (5xx or unexpected error); queued changes stay queued. */
  | { state: 'error'; sent: number; rejected: number; message: string };

function isServerError(error: unknown): boolean {
  return error instanceof ApiErrorResponse && error.error.status >= 500;
}

/** Errors that mean "try again later", as opposed to the backend refusing the change. */
function isTransient(error: unknown): boolean {
  return isUnreachable(error) || isUnauthenticated(error) || isServerError(error);
}

/** True when `status` is at or past `target` in PENDING -> IN_PROGRESS -> COMPLETED. */
function hasReached(status: TaskStatus, target: TaskStatus): boolean {
  return TASK_STATUS_FLOW.indexOf(status) >= TASK_STATUS_FLOW.indexOf(target);
}

/** Re-applies still-queued local changes on top of the backend's version of a task. */
function rebase(task: ITask, pending: QueuedCommand[]): ITask {
  return pending
    .filter((queued) => queued.command.taskId === task.taskId)
    .reduce((current, queued) => {
      try {
        return applyCommandLocally(current, queued.command);
      } catch {
        return current; // no longer applies; the backend will decide when it is sent
      }
    }, task);
}

/**
 * Offline-first access to service tasks. Reads come from the local store; changes are
 * validated, applied locally and queued, so they work with no connection. sync() sends
 * the queue to the backend in order, then refreshes the local copy.
 *
 * The backend stays the authority: if it refuses a queued change (for example another
 * device already completed the task), the change is moved to the rejected list and the
 * local copy is corrected from the backend.
 */
export class OfflineSync {
  /** Serialises local read-modify-write steps so a sync cannot overwrite a change being made. */
  private lock: Promise<void> = Promise.resolve();
  private running: Promise<SyncResult> | null = null;

  constructor(
    private readonly store: OfflineStore,
    private readonly now: () => string = () => new Date().toISOString(),
  ) {}

  getTasks(): Promise<ITask[]> {
    return this.store.getTasks();
  }

  async pendingCount(employeeId?: string): Promise<number> {
    return (await this.store.pendingCommands(employeeId)).length;
  }

  rejectedCommands(employeeId: string): Promise<RejectedCommand[]> {
    return this.store.rejectedCommands(employeeId);
  }

  dismissRejected(id: number): Promise<void> {
    return this.store.dismissRejected(id);
  }

  getLastSyncedAt(): Promise<string | null> {
    return this.store.getLastSyncedAt();
  }

  /**
   * Makes a change on the device: checks the task state machine, updates the local copy
   * and queues the change for the backend. Needs no connection.
   * Throws InvalidTaskTransitionError if the change is not allowed.
   */
  perform(employeeId: string, command: OfflineCommand): Promise<ITask> {
    return this.exclusive(async () => {
      const task = await this.store.getTask(command.taskId);
      if (!task) throw new Error('This task is not on this device yet. Sync while online first.');
      const updated = applyCommandLocally(task, command);
      await this.store.recordLocalChange(employeeId, updated, command, this.now());
      return updated;
    });
  }

  /** Sends this employee's queued changes and refreshes the local copy. Concurrent calls share one run. */
  sync(employeeId: string): Promise<SyncResult> {
    if (!this.running) {
      this.running = this.runSync(employeeId).finally(() => {
        this.running = null;
      });
    }
    return this.running;
  }

  private async runSync(employeeId: string): Promise<SyncResult> {
    let sent = 0;
    let rejected = 0;
    try {
      await authApi.csrf();
      const me = await authApi.current();
      // The session cookie belongs to someone else: never send this employee's changes under it.
      if (me.employeeId !== employeeId) return { state: 'unauthenticated', sent, rejected };

      // Always take the oldest queued change, so changes made while this sync runs are sent too.
      // Each pass removes that change (sent or rejected) or throws, so the loop always ends.
      for (;;) {
        const [queued] = await this.store.pendingCommands(employeeId);
        if (!queued) break;
        try {
          const serverTask = await sendCommand(queued.command);
          await this.settle(queued, serverTask);
          sent++;
        } catch (error) {
          if (isTransient(error)) throw error;
          // Refused (e.g. 409). If the task is already where this change wanted it (the request
          // succeeded earlier but the reply was lost, or another device did the same thing),
          // count it as done; otherwise record the rejection.
          const serverTask = await this.fetchTaskOrNull(queued.command.taskId);
          if (serverTask && hasReached(serverTask.status, targetStatus(queued.command))) {
            await this.settle(queued, serverTask);
            sent++;
          } else {
            await this.exclusive(async () => {
              await this.store.rejectCommand(queued, errorMessage(error), this.now());
              if (serverTask) await this.saveRebased(serverTask);
            });
            rejected++;
          }
        }
      }

      const serverTasks = await tasksApi.list();
      const at = this.now();
      await this.exclusive(async () => {
        const stillPending = await this.store.pendingCommands();
        await this.store.replaceAllTasks(serverTasks.map((task) => rebase(task, stillPending)));
        await this.store.setLastSyncedAt(at);
      });
      return { state: 'synced', sent, rejected, at };
    } catch (error) {
      if (isUnauthenticated(error)) return { state: 'unauthenticated', sent, rejected };
      if (isUnreachable(error)) return { state: 'offline', sent, rejected };
      return { state: 'error', sent, rejected, message: errorMessage(error) };
    }
  }

  private settle(queued: QueuedCommand, serverTask: ITask): Promise<void> {
    return this.exclusive(async () => {
      await this.store.removeCommand(queued.id);
      await this.saveRebased(serverTask);
    });
  }

  private async saveRebased(serverTask: ITask): Promise<void> {
    await this.store.saveTask(rebase(serverTask, await this.store.pendingCommands()));
  }

  /** The backend's copy of a task, null if it no longer exists. Transient errors are rethrown. */
  private async fetchTaskOrNull(taskId: string): Promise<ITask | null> {
    try {
      return await tasksApi.get(taskId);
    } catch (error) {
      if (isTransient(error)) throw error;
      return null;
    }
  }

  private exclusive<T>(work: () => Promise<T>): Promise<T> {
    const result = this.lock.then(work);
    this.lock = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }
}
