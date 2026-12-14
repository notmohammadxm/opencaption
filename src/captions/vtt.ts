import type { CaptionCue } from './types';

export function formatVttTimestamp(ms: number): string {
  const safe = Math.max(0, Math.floor(ms));
  const hours = Math.floor(safe / 3_600_000);
  const minutes = Math.floor((safe % 3_600_000) / 60_000);
  const seconds = Math.floor((safe % 60_000) / 1000);
  const millis = safe % 1000;
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':') + '.' + String(millis).padStart(3, '0');
}

export function serializeVtt(cues: CaptionCue[], mode: 'translation' | 'dual' = 'dual'): string {
  const rows = cues
    .filter((cue) => Number.isFinite(cue.startMs) && Number.isFinite(cue.endMs) && cue.endMs > cue.startMs && (cue.sourceText.trim() || cue.translatedText.trim()))
    .sort((a, b) => a.startMs - b.startMs)
    .map((cue, index) => {
      const content = mode === 'translation' ? cue.translatedText : [cue.sourceText, cue.translatedText].filter(Boolean).join('\n');
      return `${index + 1}\n${formatVttTimestamp(cue.startMs)} --> ${formatVttTimestamp(cue.endMs)}\n${content}`;
    });
  return `WEBVTT\n\n${rows.join('\n\n')}${rows.length ? '\n' : ''}`;
}