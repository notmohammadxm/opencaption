# Reference package audit

## Scope

The user-provided ZIP is a published Chrome extension release, version 1.0.7. It includes a Manifest V3 package, minified JavaScript bundles, popup/offscreen HTML, locale assets, and an AudioWorklet source file. It does **not** include the original TypeScript or React source, package.json, build scripts, source maps, or a root source license.

The audit records observed architecture and behavior. OpenDub does not copy bundled JavaScript, brand assets, CSS, product text, or Livdub service endpoints.

## Components identified

| Observed component | Responsibility | OpenDub boundary |
|---|---|---|
| Popup | Select tab/language and start or stop a session | entrypoints/popup |
| MV3 service worker | Coordinate session and tab lifecycle | entrypoints/background.ts |
| Offscreen document | Own tab MediaStream and AudioContext | entrypoints/offscreen |
| PCM AudioWorklet | Copy float samples off the render thread | public/audio/pcm-capture-worklet.js |
| WebSocket live-model client | Stream PCM and receive text/audio events | src/ai contract; replaced by local inference |
| Caption overlay | Render translation/dual captions above page | isolated Shadow DOM injected by background |
| MP3/VTT export | Persist translated speech and caption timing | VTT utility exists; MP3 planned |
| Entitlement/auth/telemetry | Paid lease, quota, identity and usage events | explicitly omitted |

## Audio path observed

1. Popup reads the active tab and requests a capture stream ID after the user presses Start.
2. The ID is passed to the background worker.
3. The worker creates or reuses an offscreen document.
4. Offscreen obtains the Chromium tab audio stream using getUserMedia with tab-source constraints.
5. The AudioContext routes original audio through a gain node to output and sends a separate analysis path to an AudioWorklet.
6. PCM is converted to mono 16 kHz signed 16-bit samples and packetized.
7. The release streams audio to a remote Gemini Live endpoint and receives translation/transcription and generated audio.
8. Caption events are shown in a page overlay; subtitle timing can use video-player time.

## Settings and features observed

- Destination-language selection.
- Original-audio gain and mix controls.
- Session Start/Stop.
- Speech recognition and translated text events.
- Live translated speech.
- Translation and dual captions.
- Video-aware subtitle placement and a YouTube timing helper.
- MP3 and WebVTT export.
- Provider-specific model selection/fallback.

## Deliberately excluded

OpenDub does not reproduce Livdub account/OAuth, paid plan, lease, device registration, usage quotas, analytics, proprietary API endpoints, product assets or bundled third-party code. The goal is a local-first project with no central service dependency.

## Licensing and clean-room boundary

A downloaded extension package is not itself a source-code reuse license. The supplied package did not include a root license granting redistribution of its bundled source. OpenDub therefore uses observed general behavior and public browser APIs as requirements, while implementing new source files independently. Do not copy proprietary bundles, artwork, names, or CSS into this project.

This technical note is not legal advice. Review applicable terms and law before conducting additional reverse engineering or redistributing any third-party package.

## Audit limits

This was a static package inspection. It cannot prove the behavior of every runtime branch, model quality, latency, or compatibility with all media websites. Minification also removes many original source-level symbols and types.