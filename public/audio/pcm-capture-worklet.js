class OpenDubPcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.frameSamples = Math.max(128, Math.round(sampleRate / 10));
    this.buffer = new Float32Array(this.frameSamples);
    this.offset = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || input.length === 0 || !input[0] || input[0].length === 0) return true;
    const channel = input[0];
    let sourceOffset = 0;
    while (sourceOffset < channel.length) {
      const count = Math.min(this.frameSamples - this.offset, channel.length - sourceOffset);
      this.buffer.set(channel.subarray(sourceOffset, sourceOffset + count), this.offset);
      this.offset += count;
      sourceOffset += count;
      if (this.offset === this.frameSamples) {
        const completed = this.buffer;
        this.port.postMessage(completed, [completed.buffer]);
        this.buffer = new Float32Array(this.frameSamples);
        this.offset = 0;
      }
    }
    return true;
  }
}
registerProcessor('opendub-pcm-capture', OpenDubPcmCaptureProcessor);