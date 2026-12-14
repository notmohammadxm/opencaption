export interface CaptionCue {
  id: string;
  startMs: number;
  endMs: number;
  sourceText: string;
  translatedText: string;
  targetLanguage: string;
}