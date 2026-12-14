import { describe, expect, it } from 'vitest';
import { canTransition, transitionSession, type SessionSnapshot } from '../src/domain/session/types';

const base: SessionSnapshot = { id: 's1', tabId: 1, status: 'requesting', captureKind: 'chromium-tab', targetLanguage: 'fa', updatedAt: 1 };

describe('session state machine', () => {
  it('allows requesting → capturing → processing', () => {
    expect(canTransition('requesting', 'capturing')).toBe(true);
    const capturing = transitionSession(base, 'capturing', { startedAt: Date.now() });
    expect(transitionSession(capturing, 'processing').status).toBe('processing');
  });
  it('rejects invalid transitions', () => {
    expect(() => transitionSession(base, 'idle')).toThrow('Invalid session transition');
  });
});
