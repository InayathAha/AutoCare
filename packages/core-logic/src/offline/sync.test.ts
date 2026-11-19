import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureApi } from '../api';
import type { IAuthUser, ITask, TaskStatus } from '../types';
import { InMemoryOfflineStore } from './store';
import { OfflineSync } from './sync';
import { InvalidTaskTransitionError } from './taskTransitions';

const BASE = 'http://backend.test/api/v1';
const MECHANIC: IAuthUser = { employeeId: 'm1', name: 'Sam Mechanic', email: 'sam@garage.test', role: 'MECHANIC' };
const OTHER: IAuthUser = { employeeId: 'm2', name: 'Pat Other', email: 'pat@garage.test', role: 'MECHANIC' };

function task(taskId: string, status: TaskStatus = 'PENDING'): ITask {
  return {
    taskId,
    invoiceId: 'inv-1',
    description: `Job ${taskId}`,
    status,
    assignedMechanicId: 'm1',
    assignedMechanicName: 'Sam Mechanic',
    billableHours: 0,
    laborCharge: 0,
    partsCost: 0,
    totalTaskCost: 0,
    usedParts: [],
    createdAt: '2026-11-12T00:00:00Z',
  };
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function apiError(status: number, code: string, message: string): Response {
  return json({ timestamp: '', status, error: '', code, message, path: '' }, status);
}

/** Minimal stand-in for the Spring Boot API, enforcing the same task state machine. */
class FakeBackend {
  online = true;
  sessionUser: IAuthUser | null = MECHANIC;
  tasks = new Map<string, ITask>();
  /** Applies the next state change but drops the reply, like a connection lost mid-request. */
  loseNextReply = false;
  requests: string[] = [];

  seed(...tasks: ITask[]) {
    tasks.forEach((t) => this.tasks.set(t.taskId, { ...t }));
  }

  fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const method = (init?.method ?? 'GET').toUpperCase();
    const path = String(input).replace(BASE, '');
    if (!this.online) throw new TypeError('Network request failed');
    this.requests.push(`${method} ${path}`);

    if (path === '/auth/csrf') return json({ token: 'csrf' });
    if (!this.sessionUser) return apiError(401, 'UNAUTHENTICATED', 'Authentication is required');
    if (path === '/auth/me') return json(this.sessionUser);
    if (method === 'GET' && path === '/tasks') return json([...this.tasks.values()]);

    const match = /^\/tasks\/([^/]+)(?:\/(start|complete))?$/.exec(path);
    const current = match && this.tasks.get(match[1]);
    if (!match || !current) return apiError(404, 'NOT_FOUND', `Task not found: ${match?.[1]}`);
    if (method === 'GET') return json(current);

    const [from, to] = match[2] === 'start' ? ['PENDING', 'IN_PROGRESS'] : ['IN_PROGRESS', 'COMPLETED'];
    if (current.status !== from) {
      return apiError(409, 'INVALID_STATE_TRANSITION', `Cannot ${match[2]} a ${current.status} task`);
    }
    const updated = { ...current, status: to as TaskStatus };
    this.tasks.set(updated.taskId, updated);
    if (this.loseNextReply) {
      this.loseNextReply = false;
      throw new TypeError('Connection reset');
    }
    return json(updated);
  };
}

let backend: FakeBackend;
let store: InMemoryOfflineStore;
let offline: OfflineSync;

beforeEach(async () => {
  backend = new FakeBackend();
  vi.stubGlobal('fetch', backend.fetch);
  configureApi({ baseUrl: BASE });
  store = new InMemoryOfflineStore();
  offline = new OfflineSync(store, () => '2026-11-12T10:00:00.000Z');
  backend.seed(task('t1'), task('t2'));
  await offline.sync(MECHANIC.employeeId); // first online sync downloads the tasks
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('OfflineSync', () => {
  it('downloads tasks on sync so they are available offline', async () => {
    expect((await offline.getTasks()).map((t) => t.taskId).sort()).toEqual(['t1', 't2']);
    expect(await offline.getLastSyncedAt()).toBe('2026-11-12T10:00:00.000Z');
  });

  it('applies changes locally and queues them while the backend is unreachable', async () => {
    backend.online = false;

    const started = await offline.perform('m1', { type: 'TASK_START', taskId: 't1' });
    const completed = await offline.perform('m1', { type: 'TASK_COMPLETE', taskId: 't1' });

    expect(started.status).toBe('IN_PROGRESS');
    expect(completed.status).toBe('COMPLETED');
    expect((await store.getTask('t1'))?.status).toBe('COMPLETED');
    expect(await offline.pendingCount('m1')).toBe(2);
    expect(backend.tasks.get('t1')?.status).toBe('PENDING');
  });

  it('refuses an invalid change offline and does not queue it', async () => {
    backend.online = false;

    await expect(offline.perform('m1', { type: 'TASK_COMPLETE', taskId: 't1' })).rejects.toBeInstanceOf(
      InvalidTaskTransitionError,
    );
    expect(await offline.pendingCount()).toBe(0);
    expect((await store.getTask('t1'))?.status).toBe('PENDING');
  });

  it('keeps the queue and reports offline when sync cannot reach the backend', async () => {
    backend.online = false;
    await offline.perform('m1', { type: 'TASK_START', taskId: 't1' });

    const result = await offline.sync('m1');

    expect(result.state).toBe('offline');
    expect(await offline.pendingCount('m1')).toBe(1);
  });

  it('sends queued changes in order once the backend is reachable again', async () => {
    backend.online = false;
    await offline.perform('m1', { type: 'TASK_START', taskId: 't1' });
    await offline.perform('m1', { type: 'TASK_COMPLETE', taskId: 't1' });
    backend.online = true;

    const result = await offline.sync('m1');

    expect(result).toMatchObject({ state: 'synced', sent: 2, rejected: 0 });
    expect(backend.tasks.get('t1')?.status).toBe('COMPLETED');
    expect(await offline.pendingCount()).toBe(0);
    const sentOrder = backend.requests.filter((r) => r.startsWith('POST'));
    expect(sentOrder).toEqual(['POST /tasks/t1/start', 'POST /tasks/t1/complete']);
  });

  it('treats a change whose reply was lost as done instead of rejecting it', async () => {
    await offline.perform('m1', { type: 'TASK_START', taskId: 't1' });
    backend.loseNextReply = true;

    expect((await offline.sync('m1')).state).toBe('offline'); // backend applied it, reply lost
    expect(await offline.pendingCount('m1')).toBe(1);

    const retry = await offline.sync('m1'); // backend now answers 409: already IN_PROGRESS
    expect(retry).toMatchObject({ state: 'synced', sent: 1, rejected: 0 });
    expect(await offline.rejectedCommands('m1')).toEqual([]);
  });

  it('accepts a change another device already made', async () => {
    backend.online = false;
    await offline.perform('m1', { type: 'TASK_START', taskId: 't1' });
    backend.online = true;
    backend.tasks.set('t1', task('t1', 'COMPLETED')); // finished elsewhere meanwhile

    const result = await offline.sync('m1');

    expect(result).toMatchObject({ state: 'synced', sent: 1, rejected: 0 });
    expect((await store.getTask('t1'))?.status).toBe('COMPLETED');
  });

  it('moves a change the backend refuses to the rejected list and corrects the local copy', async () => {
    backend.online = false;
    await offline.perform('m1', { type: 'TASK_START', taskId: 't2' });
    backend.online = true;
    backend.tasks.delete('t2'); // removed on the server while the phone was offline

    const result = await offline.sync('m1');

    expect(result).toMatchObject({ state: 'synced', sent: 0, rejected: 1 });
    const [rejected] = await offline.rejectedCommands('m1');
    expect(rejected.command).toEqual({ type: 'TASK_START', taskId: 't2' });
    expect(rejected.reason).toContain('Task not found');
    expect(await store.getTask('t2')).toBeNull();
    expect(await offline.pendingCount()).toBe(0);
  });

  it('does not send anything without a valid session for the same employee', async () => {
    backend.online = false;
    await offline.perform('m1', { type: 'TASK_START', taskId: 't1' });
    backend.online = true;

    backend.sessionUser = null; // session expired
    expect((await offline.sync('m1')).state).toBe('unauthenticated');

    backend.sessionUser = OTHER; // someone else is signed in on the backend session
    expect((await offline.sync('m1')).state).toBe('unauthenticated');

    expect(backend.requests.some((r) => r.startsWith('POST'))).toBe(false);
    expect(await offline.pendingCount('m1')).toBe(1);
  });

  it("keeps another employee's queued changes applied when refreshing", async () => {
    backend.online = false;
    await offline.perform('m2', { type: 'TASK_START', taskId: 't2' }); // queued by someone else
    backend.online = true;

    const result = await offline.sync('m1');

    expect(result.state).toBe('synced');
    expect(await offline.pendingCount('m2')).toBe(1);
    expect((await store.getTask('t2'))?.status).toBe('IN_PROGRESS'); // still shown as started
    expect(backend.tasks.get('t2')?.status).toBe('PENDING');
  });

  it('runs one sync at a time', async () => {
    const [a, b] = await Promise.all([offline.sync('m1'), offline.sync('m1')]);
    expect(a).toBe(b);
  });
});
