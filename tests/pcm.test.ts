import { describe, expect, it } from 'vitest';
import { floatToPcm16, resampleMono, PcmSegmenter } from '../src/audio/pcm';

describe('audio PCM utilities', () => {
  it('resamples a signal to the expected length', () => {
    const output = resampleMono(new Float32Array(48_000).fill(0.25), 48_000, 16_000);
    expect(output).toHaveLength(16_000);
    expect(output[100]).toBeCloseTo(0.25);
  });
  it('converts float samples to signed 16-bit PCM', () => {
    expect([...floatToPcm16(new Float32Array([-1, -0.5, 0, 0.5, 1]))]).toEqual([-32768, -16384, 0, 16384, 32767]);
  });
  it('emits bounded fixed-duration chunks', () => {
    const segmenter = new PcmSegmenter(16_000, 16_000, 1000);
    const chunks = segmenter.push(new Float32Array(32_000));
    expect(chunks).toHaveLength(2);
    expect(chunks[0].samples).toHaveLength(16_000);
  });
});
