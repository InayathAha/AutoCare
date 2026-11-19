import type { IAuthUser } from '../types';

/**
 * Access levels, mirroring backend SecurityConfig. Administrators (MANAGER) can do
 * everything. Other staff (e.g. MECHANIC) get a workshop-only level: read customers,
 * vehicles, inventory, tasks and the invoice list; create and work on tasks.
 * The backend enforces these rules; the apps use them only to hide what staff can't use.
 */
export function canManage(user: IAuthUser | null | undefined): boolean {
  return user?.role === 'MANAGER';
}

/** Human-readable label for the signed-in employee's role. */
export function roleLabel(user: IAuthUser): string {
  return canManage(user) ? 'Shop Manager' : 'Mechanic';
}
