# GitHub audio upload paths — Metro resolution repair

## Exact compilation blocker

The reported failure is the literal require in `constants/letterSoundAssets.ts:4`:

```ts
'alif.mp4': () => require('../assets/audio/alif.mp4'),
```

The latest GitHub uploads are under `assets/`, not `assets/audio/`. Metro resolves literal require paths at bundle time, even when the require is inside a deferred function. Consequently the nonexistent old path prevents both native and web/SSR bundles from compiling; catching playback errors or deferring font loading cannot repair it.

The repaired line is:

```ts
'alif.mp4': () => require('../assets/alif.mp4'),
```

All 28 manifest entries now target the exact root upload names. Logical keys used by the existing Sounds section remain unchanged. Filename aliases are explicitly mapped, not guessed at runtime:

| Logical recording key | GitHub file |
| --- | --- |
| sad.mp4 | assets/saad.mp4 |
| dad.mp4 | assets/daad.mp4 |
| taa2.mp4 (ط) | assets/tha.mp4 |
| zaa.mp4 | assets/zah.mp4 |
| ayn.mp4 | assets/ain.mp4 |
| ghayn.mp4 | assets/ghain.mp4 |
| haa2.mp4 (ه) | assets/heh.mp4 |

Other recordings use their same filename directly under `assets/`. In particular ت uses `taa.mp4`, ث uses `thaa.mp4`, ح uses `haa.mp4`, and ش uses `sheen.mp4`.

## Changed files

- `constants/letterSoundAssets.ts`: all 28 static requires target current GitHub uploads.
- `constants/letterSoundPaths.json`: shared logical-key-to-exact-path catalog for build preparation and diagnostics.
- `constants/letterSounds.ts`: exposes the catalog lookup and reports missing loader paths accurately; alphabet order and IDs are unchanged.
- `services/audio.ts`: error labels use actual upload paths; existing expo-av playback, numeric local modules, serialization, stop/unload handling and parent mute remain unchanged.
- `scripts/prepare-assets.js`: prefers verified root uploads and spelling aliases, falling back to an existing nonempty legacy audio-folder recording only when needed. Config regeneration no longer overwrites correct root paths with old audio-folder paths. It never writes to either recording location.
- `scripts/prepare-assets.test.js`: regression fixtures cover root-only uploads, replacing stale paths, root precedence, incomplete uploads, and recording preservation.
- `scripts/letter-sounds.test.js`: checks root filenames, aliases, deferred local asset modules, all 28 expo-av requests, rapid taps and parent mute.
- `docs/HUROOFI_AUDIO_PATH_FIX.md`: this diagnosis and verification status.

## Platform compatibility and preservation

This is an asset-resolution error, not a Cairo or native-build-properties incompatibility. Cairo fonts are already bundled cross-platform; `expo-build-properties` is used only by Expo's build-time configuration. Existing `.native.ts` / `.web.ts` font readers and deferred filesystem initialization are unchanged. No dependencies, permissions, Metro configuration, illustrations or tracing code were changed. No recording was modified, moved, renamed or deleted, including anything in `assets/audio/`.

## Verification status

Static require paths were matched against the 28 reported GitHub uploads. Tests include read-only exact-name and nonempty-file checks, but this editing environment has no shell or real-device execution tool; tests, final compilation and audible phone playback could not be run here.

On exported source:

```sh
node --test scripts/letter-sounds.test.js scripts/prepare-assets.test.js scripts/font-file-compat.test.js
npx tsc --noEmit
```

Reload the OnSpace preview to load the repaired bundle, leave parent mute off and tap the letters. No remote recording URI or filesystem-based audio playback is used.
