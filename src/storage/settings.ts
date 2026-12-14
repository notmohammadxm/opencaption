import { browser } from 'wxt/browser';

export interface OpenDubSettings {
  targetLanguage: string;
  originalAudioVolume: number;
  dubbedAudioVolume: number;
  captionMode: 'off' | 'translation' | 'dual';
  captionPosition: 'top' | 'bottom';
  captionFontScale: number;
  asrModel: string;
  translationModel: string;
}

export const DEFAULT_SETTINGS: OpenDubSettings = {
  targetLanguage: 'fa',
  originalAudioVolume: 0.35,
  dubbedAudioVolume: 1,
  captionMode: 'dual',
  captionPosition: 'bottom',
  captionFontScale: 1,
  asrModel: 'onnx-community/whisper-base',
  translationModel: 'huggingworld/m2m100_418M',
};

const SETTINGS_KEY = 'opendub.settings.v1';

export async function loadSettings(): Promise<OpenDubSettings> {
  const stored = await browser.storage.local.get(SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS, ...(stored[SETTINGS_KEY] as Partial<OpenDubSettings> | undefined) };
}

export async function saveSettings(settings: OpenDubSettings): Promise<void> {
  await browser.storage.local.set({ [SETTINGS_KEY]: settings });
}