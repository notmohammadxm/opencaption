export interface EngineProgress {
  stage: 'asr-download' | 'asr-load' | 'translation-download' | 'translation-load' | 'ready';
  progress?: number;
  message: string;
}

export interface DubbingEngineConfig {
  targetLanguage: string;
  preferredSourceLanguage?: string;
  onProgress?: (progress: EngineProgress) => void;
  onCaption?: (sourceText: string, translatedText: string, startMs: number, endMs: number) => void;
}

export interface DubbingEngine {
  load(config: DubbingEngineConfig): Promise<void>;
  processPcm(samples: Int16Array, sampleRate: number, timing?: { startMs: number; endMs: number }): Promise<void>;
  stop(): Promise<void>;
}