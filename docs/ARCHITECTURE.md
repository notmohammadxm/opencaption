# Architecture

## Layers

### Extension shell
Popup handles explicit user intent. Background service worker owns session coordination, permissions, tab lifecycle and recovery. Neither layer performs model inference.

### Capture runtime
The Chromium offscreen document owns the media stream and AudioContext. Audio graph contains an audible original-audio passthrough and a muted analysis route feeding AudioWorklet. Render-thread code only copies bounded PCM frames; resampling, segmentation and inference happen outside the audio render callback.

### Domain/session
Session lifecycle is typed and guarded. Session IDs are local UUIDs. No page title, full URL, account ID, or identity is included in session records.

### AI engine
The DubbingEngine boundary isolates ASR, translation and TTS. Initial implementation uses short chunked inference. Future providers can replace each stage without coupling the UI to a vendor.

### Captions/export
Caption cues contain source/target text and a monotonic media timeline. UI can render translation-only or dual-language captions. VTT serializer uses the cue records as the source of truth.

### Storage/privacy
Only local preferences and transient session metadata are persisted. Audio and transcripts remain in memory by default. No remote audio service, accounts, analytics or quota endpoints.

## Reliability

- Bounded inference queue; drop stale chunks rather than allowing latency to grow indefinitely.
- Per-session cancellation and idempotent Stop.
- Always release MediaStream tracks, AudioNodes and AudioContext.
- Never resume capture automatically after restart.
- Model downloads require explicit permission and visible progress.
- Report inference lag rather than claiming a fixed latency target.