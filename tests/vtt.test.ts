import { describe, expect, it } from 'vitest';
import { formatVttTimestamp, serializeVtt } from '../src/captions/vtt';

describe('WebVTT serialization', () => {
  it('formats timestamps with milliseconds', () => {
    expect(formatVttTimestamp(3_723_004)).toBe('01:02:03.004');
  });
  it('serializes a dual-language cue', () => {
    const vtt = serializeVtt([{ id: '1', startMs: 1000, endMs: 2500, sourceText: 'Hello', translatedText: 'سلام', targetLanguage: 'fa' }]);
    expect(vtt).toContain('WEBVTT');
    expect(vtt).toContain('00:00:01.000 --> 00:00:02.500');
    expect(vtt).toContain('Hello\nسلام');
  });
  it('ignores invalid-duration cues', () => {
    expect(serializeVtt([{ id: 'x', startMs: 5, endMs: 5, sourceText: 'a', translatedText: 'b', targetLanguage: 'fa' }])).toBe('WEBVTT\n\n');
  });
});
