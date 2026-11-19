import { tasksApi } from '../api';
import type { ITask, TaskStatus } from '../types';
import { assertTransition } from './taskTransitions';

/**
 * A change made on the device that must be sent to the backend. Commands are queued
 * in order while offline and replayed in the same order when the backend is reachable.
 * To support another offline action, add a variant here and handle it in the three
 * functions below.
 */
export type OfflineCommand =
  | { type: 'TASK_START'; taskId: string }
  | { type: 'TASK_COMPLETE'; taskId: string };

/** A command waiting in the outbox. `employeeId` is who made it; only their session may send it. */
export interface QueuedCommand {
  id: number;
  employeeId: string;
  command: OfflineCommand;
  createdAt: string;
}

/** A command the backend refused, kept so the user can see what did not sync and why. */
export interface RejectedCommand extends QueuedCommand {
  reason: string;
  rejectedAt: string;
}

/** The task status a command moves its task to. */
export function targetStatus(command: OfflineCommand): TaskStatus {
  switch (command.type) {
    case 'TASK_START':
      return 'IN_PROGRESS';
    case 'TASK_COMPLETE':
      return 'COMPLETED';
  }
}

/**
 * Applies a command to the local copy of a task (optimistic update), enforcing the
 * task state machine. Throws InvalidTaskTransitionError if the change is not allowed.
 */
export function applyCommandLocally(task: ITask, command: OfflineCommand): ITask {
  const to = targetStatus(command);
  assertTransition(task.status, to);
  return { ...task, status: to };
}

/** Sends one command to the Spring Boot API and returns the backend's version of the task. */
export function sendCommand(command: OfflineCommand): Promise<ITask> {
  switch (command.type) {
    case 'TASK_START':
      return tasksApi.start(command.taskId);
    case 'TASK_COMPLETE':
      return tasksApi.complete(command.taskId);
  }
}

/** Human-readable description of a command, for the "changes waiting to sync" list. */
export function describeCommand(command: OfflineCommand): string {
  switch (command.type) {
    case 'TASK_START':
      return 'Start task';
    case 'TASK_COMPLETE':
      return 'Complete task';
  }
}
