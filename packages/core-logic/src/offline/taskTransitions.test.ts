import { describe, expect, it } from 'vitest';
import { assertTransition, canTransition, InvalidTaskTransitionError, nextTaskStatus } from './taskTransitions';

describe('task state machine (client copy of ServiceTask rules)', () => {
  it('moves only forward one step at a time', () => {
    expect(nextTaskStatus('PENDING')).toBe('IN_PROGRESS');
    expect(nextTaskStatus('IN_PROGRESS')).toBe('COMPLETED');
    expect(nextTaskStatus('COMPLETED')).toBeNull();
  });

  it('allows PENDING -> IN_PROGRESS -> COMPLETED', () => {
    expect(canTransition('PENDING', 'IN_PROGRESS')).toBe(true);
    expect(canTransition('IN_PROGRESS', 'COMPLETED')).toBe(true);
  });

  it('rejects skipping, going backwards and leaving COMPLETED', () => {
    expect(canTransition('PENDING', 'COMPLETED')).toBe(false);
    expect(canTransition('IN_PROGRESS', 'PENDING')).toBe(false);
    expect(canTransition('COMPLETED', 'IN_PROGRESS')).toBe(false);
    expect(() => assertTransition('COMPLETED', 'PENDING')).toThrow(InvalidTaskTransitionError);
  });
});
