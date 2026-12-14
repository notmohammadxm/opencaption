# Repository workflow

This project is developed on feature branches. Keep source, tests, docs and CI changes in the same pull request where practical.

Recommended commit prefixes: feat:, fix:, test:, docs:, refactor:, build:.

Before a pull request:
```bash
npm install
npm run typecheck
npm test
npm run build:chrome
npm run build:firefox
```

Never commit downloaded model weights, browser profiles, user audio, transcripts, API keys, private model tokens, or generated extension signing keys. Model assets should be fetched into the runtime cache after user consent.