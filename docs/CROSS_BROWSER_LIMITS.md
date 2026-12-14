# Cross-browser capture limits

## Chrome / Chromium

The full MVP capture route uses the Chromium tabCapture API and an MV3 offscreen document. Chrome requires capture to begin from a user gesture. The captured stream must be connected to an AudioContext destination if the original tab audio is to remain audible.

## Firefox

Firefox WebExtensions does not expose the same chrome.tabCapture API. Capturing an HTMLMediaElement with captureStream() is a different, narrower mechanism and cannot guarantee whole-tab audio. It may fail for cross-origin/DRM media and does not capture arbitrary Web Audio graphs, browser chrome, or system output.

The Firefox build is provided as a compatible extension shell. A media-element adapter is a separate implementation task and must be capability-tested per site. Do not advertise it as full-tab capture.

## Product promise

One repository and shared domain/audio/AI code; browser-specific capture adapters. Chrome receives the full supported path first. Firefox support is capability-based and must disclose unsupported pages rather than silently claiming parity.