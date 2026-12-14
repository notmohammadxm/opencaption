export interface CaptureSession {
  readonly stream: MediaStream;
  readonly source: 'tab' | 'media-element';
  stop(): Promise<void>;
}

export interface AudioCaptureAdapter {
  readonly id: string;
  isSupported(): Promise<boolean>;
  capture(tabId: number): Promise<CaptureSession>;
}
