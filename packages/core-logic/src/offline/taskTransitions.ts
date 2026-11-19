import type { TaskStatus } from '../types';

/**
 * Client-side copy of the ServiceTask state machine (PENDING -> IN_PROGRESS -> COMPLETED),
 * used to validate changes made while offline before they are queued.
 *
 * The Java domain (ServiceTask) is still the authority: every queued change is
 * re-validated by the backend when it syncs, and a change the backend refuses is
 * reported back to the user as rejected.
 */
export const TASK_STATUS_FLOW: readonly TaskStatus[] = ['PENDING', 'IN_PROGRESS', 'COMPLETED'];

export class InvalidTaskTransitionError extends Error {
  constructor(
    readonly from: TaskStatus,
    readonly to: TaskStatus,
  ) {
    super(`A task cannot move from ${from.replace('_', ' ')} to ${to.replace('_', ' ')}.`);
    this.name = 'InvalidTaskTransitionError';
  }
}

/** The only status a task may move to next, or null once it is COMPLETED. */
export function nextTaskStatus(status: TaskStatus): TaskStatus | null {
  const index = TASK_STATUS_FLOW.indexOf(status);
  return index >= 0 && index < TASK_STATUS_FLOW.length - 1 ? TASK_STATUS_FLOW[index + 1] : null;
}

export function canTransition(from: TaskStatus, to: TaskStatus): boolean {
  return nextTaskStatus(from) === to;
}

export function assertTransition(from: TaskStatus, to: TaskStatus): void {
  if (!canTransition(from, to)) throw new InvalidTaskTransitionError(from, to);
}
