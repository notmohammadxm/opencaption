import type { SessionSnapshot } from './session/types';

export interface CaptionCueMessage {
  id: string;
  startMs: number;
  endMs: number;
  sourceText: string;
  translatedText: string;
  targetLanguage: string;
}

export type ExtensionMessage =
  | { type: 'SESSION_START'; tabId: number; streamId?: string; targetLanguage: string }
  | { type: 'SESSION_STOP'; reason?: string }
  | { type: 'SESSION_GET' }
  | { type: 'SESSION_STATE'; session: SessionSnapshot | null }
  | { type: 'CAPTION_CUE'; cue: CaptionCueMessage }
  | { type: 'ENGINE_STATUS'; status: 'loading' | 'ready' | 'error'; message?: string }
  | { type: 'OFFSCREEN_START'; streamId: string; sessionId: string; targetLanguage: string }
  | { type: 'OFFSCREEN_STOP' };

export function isExtensionMessage(value: unknown): value is ExtensionMessage {
  if (!value || typeof value !== 'object' || !('type' in value)) return false;
  const type = (value as { type?: unknown }).type;
  return typeof type === 'string' && [
    'SESSION_START', 'SESSION_STOP', 'SESSION_GET', 'SESSION_STATE',
    'CAPTION_CUE', 'ENGINE_STATUS', 'OFFSCREEN_START', 'OFFSCREEN_STOP',
  ].includes(type);
}