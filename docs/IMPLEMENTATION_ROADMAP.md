# Implementation roadmap

## Foundation

- [x] WXT project and dual browser build targets.
- [x] Shared domain types and session state machine.
- [x] Chromium tab capture → offscreen audio runtime → AudioWorklet path.
- [x] Original audio passthrough and PCM segmentation.
- [x] Local AI provider boundary and initial Transformers.js adapter.
- [x] Caption cue type and WebVTT serializer.
- [x] Basic popup, settings storage and unit tests.

## Next increments

1. Test capture lifecycle across tab close, navigation, reload, suspend/resume and repeated Start/Stop.
2. Add persistent audio output mixer for synthesized speech, original volume, ducking and playback scheduling.
3. Add streaming/partial ASR with VAD and bounded queue/backpressure; replace coarse five-second latency with measured adaptive windows.
4. Validate model revisions, tokenizer language codes, quantization and browser memory requirements. Keep model metadata and license URLs in a checked-in registry.
5. Add model manager with explicit download consent, progress, cache management and storage estimates.
6. Add source/translation caption modes, placement settings and video player time synchronization.
7. Add MP3 export with an independently licensed encoder and WebVTT export.
8. Build Firefox media-element capture as an explicitly limited adapter, with a per-site support matrix.
9. Add Playwright/browser integration tests and real device benchmarks.

## Release gates

- No data upload from capture path.
- Start/Stop and cleanup are idempotent.
- No unbounded audio buffers.
- Model licenses and voice licenses documented.
- Chrome MV3 package validated in a clean profile.
- Firefox claims match the exact tested capture capabilities.
- Test results and unsupported sites published.