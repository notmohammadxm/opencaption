export interface PcmChunk {
  samples: Int16Array;
  sampleRate: number;
  startMs: number;
  endMs: number;
}

export function resampleMono(input: Float32Array, inputRate: number, outputRate: number): Float32Array {
  if (!Number.isFinite(inputRate) || !Number.isFinite(outputRate) || inputRate <= 0 || outputRate <= 0) {
    throw new RangeError('Sample rates must be positive finite numbers');
  }
  if (input.length === 0) return new Float32Array();
  if (inputRate === outputRate) return input.slice();
  const outputLength = Math.max(1, Math.floor(input.length * outputRate / inputRate));
  const output = new Float32Array(outputLength);
  const ratio = inputRate / outputRate;
  for (let i = 0; i < outputLength; i += 1) {
    const position = i * ratio;
    const left = Math.floor(position);
    const right = Math.min(left + 1, input.length - 1);
    const fraction = position - left;
    output[i] = input[left] * (1 - fraction) + input[right] * fraction;
  }
  return output;
}

export function floatToPcm16(input: Float32Array): Int16Array {
  const output = new Int16Array(input.length);
  for (let i = 0; i < input.length; i += 1) {
    const sample = Math.max(-1, Math.min(1, input[i]));
    output[i] = sample < 0 ? Math.round(sample * 0x8000) : Math.round(sample * 0x7fff);
  }
  return output;
}

export class PcmSegmenter {
  private pending: Float32Array;
  private writeIndex = 0;
  private capturedSamples = 0;
  private readonly targetInputSamples: number;

  constructor(private readonly inputRate: number, private readonly outputRate = 16_000, segmentMs = 5_000) {
    if (!Number.isFinite(inputRate) || inputRate <= 0 || !Number.isFinite(segmentMs) || segmentMs <= 0) {
      throw new RangeError('Input sample rate and segment duration must be positive');
    }
    this.targetInputSamples = Math.max(1, Math.round(inputRate * segmentMs / 1000));
    this.pending = new Float32Array(this.targetInputSamples);
  }

  push(frame: Float32Array): PcmChunk[] {
    const chunks: PcmChunk[] = [];
    let offset = 0;
    while (offset < frame.length) {
      const count = Math.min(this.targetInputSamples - this.writeIndex, frame.length - offset);
      this.pending.set(frame.subarray(offset, offset + count), this.writeIndex);
      this.writeIndex += count;
      offset += count;
      if (this.writeIndex === this.targetInputSamples) {
        const samples = floatToPcm16(resampleMono(this.pending, this.inputRate, this.outputRate));
        const startMs = this.capturedSamples / this.inputRate * 1000;
        this.capturedSamples += this.targetInputSamples;
        const endMs = this.capturedSamples / this.inputRate * 1000;
        chunks.push({ samples, sampleRate: this.outputRate, startMs, endMs });
        this.pending = new Float32Array(this.targetInputSamples);
        this.writeIndex = 0;
      }
    }
    return chunks;
  }

  reset(): void {
    this.pending.fill(0);
    this.writeIndex = 0;
    this.capturedSamples = 0;
  }
}