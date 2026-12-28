# TTS Multi-Voice Audio Generator v2.0.12

## Fixes

- **Truncated cloud audio is no longer cached permanently** — one-shot REST engines (Azure / Google) now get a synthesis integrity check: the transport layer compares `Content-Length` against the bytes actually received, and the content layer cross-checks the decoded duration against a text-derived duration floor, so a truncated segment is retried instead of written to the cache. Previously only the Edge streaming path had this protection.
- **Windows signing certificate password moved to a repository secret** — the certificate password is no longer hard-coded in the repo; CI injects it via `WIN_CODESIGN_PASSWORD`. When unset locally, the build degrades to unsigned so development is not blocked.

## Engineering

- Docs aligned with the actual structure: the `audioProcessor/` directory, 3-platform CI jobs, and 15 release assets.
- New integrity-check unit tests (`tests/integrity.test.ts`).

---

Full changelog: [UPGRADE.md](https://github.com/pollybird/tts_multivoice_audio_generator/blob/main/UPGRADE.md)
