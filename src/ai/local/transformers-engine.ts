import { env, pipeline } from '@huggingface/transformers';
import type { DubbingEngine, DubbingEngineConfig } from '../contracts';
import { BrowserLocalTts } from './browser-tts';

interface ModelSettings { asrModel: string; translationModel: string; }
const DEFAULTS: ModelSettings = {
  asrModel: 'onnx-community/whisper-base',
  translationModel: 'huggingworld/m2m100_418M',
};
type PipelineFn = (input: unknown, options?: Record<string, unknown>) => Promise<unknown>;

/**
 * Experimental chunked local inference adapter.
 * Model IDs, language codes, weights licenses and browser memory use must be validated before release.
 */
export class TransformersLocalDubbingEngine implements DubbingEngine {
  private asr: PipelineFn | null = null;
  private translator: PipelineFn | null = null;
  private readonly tts = new BrowserLocalTts();
  private config: DubbingEngineConfig | null = null;
  private stopped = false;
  private busy = false;
  private queue: Array<{ samples: Int16Array; sampleRate: number; startMs: number; endMs: number }> = [];

  constructor(private readonly models: ModelSettings = DEFAULTS) {
    env.allowRemoteModels = true;
    env.allowLocalModels = true;
    env.useBrowserCache = true;
  }

  async load(config: DubbingEngineConfig): Promise<void> {
    this.config = config;
    this.stopped = false;
    config.onProgress?.({ stage: 'asr-load', message: 'Loading local speech recognition model…' });
    this.asr = await this.loadPipeline('automatic-speech-recognition', this.models.asrModel);
    config.onProgress?.({ stage: 'translation-load', message: 'Loading local translation model…' });
    this.translator = await this.loadPipeline('translation', this.models.translationModel);
    await this.tts.load();
    config.onProgress?.({ stage: 'ready', message: 'Local inference components are ready.' });
  }

  async processPcm(samples: Int16Array, sampleRate: number, timing = { startMs: 0, endMs: 5000 }): Promise<void> {
    if (this.stopped || !this.config || !this.asr || !this.translator) return;
    this.queue.push({ samples: samples.slice(), sampleRate, ...timing });
    if (this.queue.length > 2) this.queue.shift();
    if (!this.busy) void this.drain();
  }

  private async drain(): Promise<void> {
    if (this.busy || this.stopped) return;
    this.busy = true;
    try {
      while (this.queue.length && !this.stopped && this.config && this.asr && this.translator) {
        const segment = this.queue.shift()!;
        const audio = new Float32Array(segment.samples.length);
        for (let i = 0; i < audio.length; i += 1) audio[i] = segment.samples[i] / (segment.samples[i] < 0 ? 32768 : 32767);
        const recognition = await this.asr(audio, { sampling_rate: segment.sampleRate, return_timestamps: false });
        const sourceText = this.extractText(recognition);
        if (!sourceText || this.stopped) continue;
        const detectedLanguage = this.extractLanguage(recognition) ?? this.config.preferredSourceLanguage ?? 'en';
        const translated = await this.translator(sourceText, {
          src_lang: this.toM2mLanguage(detectedLanguage),
          tgt_lang: this.toM2mLanguage(this.config.targetLanguage),
        });
        const translatedText = this.extractText(translated);
        if (!translatedText || this.stopped) continue;
        this.config.onCaption?.(sourceText, translatedText, segment.startMs, segment.endMs);
        try { this.tts.speak(translatedText, this.config.targetLanguage); }
        catch (error) {
          this.config.onProgress?.({ stage: 'ready', message: error instanceof Error ? error.message : 'No local voice is available.' });
        }
      }
    } catch (error) {
      this.config?.onProgress?.({ stage: 'ready', message: error instanceof Error ? error.message : 'Local inference failed.' });
    } finally {
      this.busy = false;
      if (this.queue.length && !this.stopped) void this.drain();
    }
  }

  private extractLanguage(result: unknown): string | undefined {
    if (!result || typeof result !== 'object') return undefined;
    const record = result as { language?: unknown; chunks?: Array<{ language?: unknown }> };
    const value = record.language ?? record.chunks?.find((chunk) => chunk.language)?.language;
    return typeof value === 'string' ? value : undefined;
  }

  private toM2mLanguage(language: string): string {
    const normalized = language.toLowerCase().replace('_', '-');
    const aliases: Record<string, string> = {
      'pt-br': 'pt', 'pt-pt': 'pt', 'zh-cn': 'zh', 'zh-tw': 'zh', 'ar-eg': 'ar',
      english: 'en', persian: 'fa', farsi: 'fa', spanish: 'es', french: 'fr',
      german: 'de', japanese: 'ja', korean: 'ko', chinese: 'zh', arabic: 'ar',
    };
    return aliases[normalized] ?? normalized.split('-')[0];
  }

  async stop(): Promise<void> {
    this.stopped = true;
    this.queue = [];
    this.tts.stop();
    this.asr = null;
    this.translator = null;
  }

  private async loadPipeline(task: string, model: string): Promise<PipelineFn> {
    if ('gpu' in navigator) {
      try { return await pipeline(task as never, model, { dtype: 'q8', device: 'webgpu' }) as unknown as PipelineFn; }
      catch { /* WebGPU may exist but be unsupported by this model or driver. */ }
    }
    return await pipeline(task as never, model, { dtype: 'q8', device: 'wasm' }) as unknown as PipelineFn;
  }

  private extractText(value: unknown): string {
    if (typeof value === 'string') return value.trim();
    if (Array.isArray(value)) {
      const first = value[0] as { translation_text?: unknown; text?: unknown } | undefined;
      return String(first?.translation_text ?? first?.text ?? '').trim();
    }
    if (value && typeof value === 'object') {
      const item = value as { translation_text?: unknown; text?: unknown };
      return String(item.translation_text ?? item.text ?? '').trim();
    }
    return '';
  }
}