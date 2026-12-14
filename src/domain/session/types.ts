export type SessionStatus = 'idle' | 'requesting' | 'capturing' | 'processing' | 'stopping' | 'failed';
export type CaptureKind = 'chromium-tab' | 'firefox-media-element' | 'none';

export interface SessionSnapshot {
  id: string;
  tabId: number;
  status: SessionStatus;
  captureKind: CaptureKind;
  targetLanguage: string;
  startedAt?: number;
  updatedAt: number;
  error?: string;
}

export interface StartSessionRequest {
  tabId: number;
  streamId?: string;
  targetLanguage: string;
}

export const SESSION_TRANSITIONS: Record<SessionStatus, readonly SessionStatus[]> = {
  idle: ['requesting'],
  requesting: ['capturing', 'failed', 'stopping'],
  capturing: ['processing', 'stopping', 'failed'],
  processing: ['capturing', 'stopping', 'failed'],
  stopping: ['idle', 'failed'],
  failed: ['requesting', 'stopping', 'idle'],
};

export function canTransition(from: SessionStatus, to: SessionStatus): boolean {
  return SESSION_TRANSITIONS[from].includes(to);
}

export function transitionSession(current: SessionSnapshot, next: SessionStatus, patch: Partial<SessionSnapshot> = {}): SessionSnapshot {
  if (current.status !== next && !canTransition(current.status, next)) {
    throw new Error(`Invalid session transition: ${current.status} -> ${next}`);
  }
  return {
    ...current, ...patch, status: next, updatedAt: Date.now(),
    ...(next === 'failed' && !patch.error ? { error: 'Unknown session error' } : {}),
    ...(next === 'idle' ? { error: undefined, startedAt: undefined } : {}),
  };
}