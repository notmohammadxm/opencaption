import { browser } from 'wxt/browser';
import { PcmSegmenter } from '../../src/audio/pcm';
import { TransformersLocalDubbingEngine } from '../../src/ai/local/transformers-engine';
import type { ExtensionMessage } from '../../src/domain/messages';
import { transitionSession, type SessionSnapshot } from '../../src/domain/session/types';
import { loadSettings } from '../../src/storage/settings';

let stream: MediaStream | null = null;
let audioContext: AudioContext | null = null;
let source: MediaStreamAudioSourceNode | null = null;
let originalGain: GainNode | null = null;
let worklet: AudioWorkletNode | null = null;
let silentGain: GainNode | null = null;
let engine: TransformersLocalDubbingEngine | null = null;
let segmenter: PcmSegmenter | null = null;
let activeSessionId: string | null = null;

async function publishSession(session: SessionSnapshot): Promise<void> {
  await browser.storage.local.set({ 'opendub.session.v1': session });
  await browser.runtime.sendMessage({ type: 'SESSION_STATE', session }).catch(() => undefined);
}

async function stopRuntime(): Promise<void> {
  activeSessionId = null;
  await engine?.stop(); engine = null;
  if (worklet) { worklet.port.onmessage = null; worklet.disconnect(); worklet = null; }
  source?.disconnect(); source = null;
  originalGain?.disconnect(); originalGain = null;
  silentGain?.disconnect(); silentGain = null;
  stream?.getTracks().forEach((track) => track.stop()); stream = null;
  if (audioContext) { await audioContext.close().catch(() => undefined); audioContext = null; }
  segmenter?.reset(); segmenter = null;
}

async function startRuntime(message: Extract<ExtensionMessage, {type:'OFFSCREEN_START'}>): Promise<void> {
  await stopRuntime();
  const stored = await browser.storage.local.get('opendub.session.v1');
  const session = stored['opendub.session.v1'] as SessionSnapshot | null;
  if (!session || session.id !== message.sessionId) throw new Error('Session metadata is missing or stale.');
  activeSessionId = message.sessionId;
  engine = new TransformersLocalDubbingEngine();
  await browser.runtime.sendMessage({ type: 'ENGINE_STATUS', status: 'loading', message: 'Loading local AI models…' });
  await engine.load({
    targetLanguage: message.targetLanguage,
    preferredSourceLanguage: 'en',
    onProgress: (progress) => void browser.runtime.sendMessage({
      type: 'ENGINE_STATUS', status: progress.stage === 'ready' ? 'ready' : 'loading', message: progress.message,
    }),
    onCaption: (sourceText, translatedText, startMs, endMs) => {
      void browser.runtime.sendMessage({
        type: 'CAPTION_CUE',
        cue: { id: crypto.randomUUID(), startMs, endMs, sourceText, translatedText, targetLanguage: message.targetLanguage },
      });
    },
  });
  if (activeSessionId !== message.sessionId) { await stopRuntime(); return; }

  stream = await navigator.mediaDevices.getUserMedia({
    audio: { mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: message.streamId } } as unknown as MediaTrackConstraints,
    video: false,
  } as MediaStreamConstraints);
  audioContext = new AudioContext({ latencyHint: 'interactive' });
  source = audioContext.createMediaStreamSource(stream);
  originalGain = audioContext.createGain();
  const settings = await loadSettings();
  originalGain.gain.setTargetAtTime(settings.originalAudioVolume, audioContext.currentTime, 0.04);
  source.connect(originalGain).connect(audioContext.destination);

  await audioContext.audioWorklet.addModule(browser.runtime.getURL('/audio/pcm-capture-worklet.js'));
  worklet = new AudioWorkletNode(audioContext, 'opendub-pcm-capture', {
    numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1],
  });
  silentGain = audioContext.createGain();
  silentGain.gain.value = 0;
  source.connect(worklet).connect(silentGain).connect(audioContext.destination);
  segmenter = new PcmSegmenter(audioContext.sampleRate, 16_000, 5_000);

  worklet.port.onmessage = (event: MessageEvent<Float32Array>) => {
    if (!segmenter || !engine || activeSessionId !== message.sessionId) return;
    const frame = event.data instanceof Float32Array ? event.data : new Float32Array(event.data as unknown as ArrayBuffer);
    for (const chunk of segmenter.push(frame)) {
      void engine.processPcm(chunk.samples, chunk.sampleRate, { startMs: chunk.startMs, endMs: chunk.endMs });
    }
  };
  await audioContext.resume();
  const storedAgain = await browser.storage.local.get('opendub.session.v1');
  const latest = storedAgain['opendub.session.v1'] as SessionSnapshot | null;
  if (activeSessionId !== message.sessionId || !latest || latest.id !== message.sessionId) { await stopRuntime(); return; }
  await publishSession(transitionSession(latest, 'capturing', { startedAt: Date.now() }));
  await publishSession(transitionSession({ ...latest, status: 'capturing' }, 'processing'));
  await browser.runtime.sendMessage({ type: 'ENGINE_STATUS', status: 'ready', message: 'Local dubbing pipeline is running.' });
}

browser.runtime.onMessage.addListener((raw: unknown) => {
  const message = raw as ExtensionMessage;
  if (message?.type === 'OFFSCREEN_START') {
    void startRuntime(message).catch(async (error: unknown) => {
      await stopRuntime();
      const stored = await browser.storage.local.get('opendub.session.v1');
      const current = stored['opendub.session.v1'] as SessionSnapshot | null;
      if (current && current.status !== 'failed') {
        await publishSession(transitionSession(current, 'failed', { error: error instanceof Error ? error.message : String(error) }));
      }
      await browser.runtime.sendMessage({ type: 'ENGINE_STATUS', status: 'error', message: error instanceof Error ? error.message : String(error) });
    });
  } else if (message?.type === 'OFFSCREEN_STOP') {
    void stopRuntime();
  }
});