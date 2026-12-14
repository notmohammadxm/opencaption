# Local AI model policy

## Pipeline

PCM → ASR → text translation → local speech synthesis → audio mixer.

Every stage is a separate capability. A language appearing in the destination selector does not mean a matching ASR, translation, and offline voice model is installed or validated.

## Initial experimental defaults

- ASR: onnx-community/whisper-base via Transformers.js.
- Translation: huggingworld/m2m100_418M via Transformers.js.
- Speech synthesis: browser Web Speech API, selecting only voices reported as local by the browser.

These model identifiers are experimental defaults, not production-validated recommendations. Model compatibility, language token codes, weights format, memory use, and licensing must be validated for each pinned revision.

## Why this is not yet a 79-language guarantee

The language list is product metadata derived from the supplied Livdub review. Real end-to-end support requires the intersection of:
1. an ASR model that recognizes the source language,
2. a translation model that supports the source/target pair,
3. an installed offline TTS voice for the target language,
4. a tested runtime/device combination.

Missing one stage means the target cannot be dubbed locally. The UI should show actual installed and tested capabilities, not imply support from a static list.

## Licensing

Application code is Apache-2.0. Model weights, tokenizers, datasets and voices have separate terms. Do not bundle a non-commercial model in a general-purpose distribution without reviewing its license. Store a license URL and revision/hash for every downloadable model.