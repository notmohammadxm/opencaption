# OpenDub

Local-first, free and open-source live dubbing for browser media.

OpenDub is a clean-room reimplementation of the live dubbing workflow observed in the supplied Livdub Chrome release package. It is not a fork and does not contain Livdub's proprietary bundles, branding, account system, subscription logic, or telemetry.

## Project status

**Early engineering scaffold — not production-ready.**

The initial implementation establishes:
- WXT + TypeScript extension workspace for Chrome and Firefox builds.
- MV3 service-worker session coordinator.
- Chromium tab-audio capture via tabCapture and an offscreen document.
- Original-audio passthrough plus AudioWorklet PCM capture.
- PCM conversion, chunking, session state machine, and typed runtime messages.
- Pluggable local AI boundary, with an initial Transformers.js ASR/translation adapter.
- Browser-local speech synthesis adapter and WebVTT serialization.
- Unit tests and CI workflow.

Known gaps are tracked in docs/IMPLEMENTATION_ROADMAP.md: Firefox does not provide Chromium's tabCapture API, local voice availability is platform-dependent, all 79 language paths are not validated, and production-grade low-latency dubbing/MP3 export are not complete.

## Development

Requirements: Node.js 20.19+ or 22.12+, npm, and Chrome 116+ for full tab capture.

```bash
npm install
npm run dev:chrome
npm run dev:firefox
npm run typecheck
npm test
npm run build
```

Chrome capture requires a user gesture. Model downloads are initiated only after explicit user consent and cached by the local inference runtime. Audio is not sent to an OpenDub-operated server.

## Architecture

```text
Popup
  └─ user gesture / tab selection
      └─ Background service worker
          └─ Offscreen audio runtime
              ├─ original audio passthrough
              └─ AudioWorklet → PCM segmenter
                  └─ local DubbingEngine
                      ├─ ASR
                      ├─ translation
                      ├─ local TTS
                      └─ caption events → Shadow DOM overlay / VTT
```

See docs/ for the reference-package audit, architecture, local-model licensing, browser differences, and roadmap.

## Free software and model licensing

OpenDub application source is Apache-2.0. Model weights, tokenizer assets, voices, and browser APIs retain their own licenses. The app's Apache license does not relicense model downloads. Review model licenses before redistribution or commercial use.

## Privacy principles

- No user account, subscription, entitlement lease, quota service, analytics, or remote audio relay.
- Capture starts only after explicit user action.
- Raw PCM and transcripts stay in memory by default.
- Model files are fetched from the model host only after permission is granted, then cached locally.
- No automatic resume of capture after browser restart.

## Reference and implementation boundary

The supplied ZIP was a minified release artifact, not the original source repository. OpenDub uses it as a behavioral reference and independently implements the architecture. See docs/REFERENCE_CODE_AUDIT.md.
