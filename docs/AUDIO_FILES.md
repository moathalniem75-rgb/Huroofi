# Bundled letter recordings

Letter Sounds uses the exact mapping in `constants/letterSounds.ts`. Recordings stay in `assets/audio/` with their original filenames. `assets/audio/registry.ts` is not used by playback and is never modified.

| Order | Letter | Required recording |
|---|---|---|
|01|ا|assets/audio/alif.mp4|
|02|ب|assets/audio/baa.mp4|
|03|ت|assets/audio/taa.mp4|
|04|ث|assets/audio/thaa.mp4|
|05|ج|assets/audio/jeem.mp4|
|06|ح|assets/audio/haa.mp4|
|07|خ|assets/audio/khaa.mp4|
|08|د|assets/audio/dal.mp4|
|09|ذ|assets/audio/thal.mp4|
|10|ر|assets/audio/raa.mp4|
|11|ز|assets/audio/zay.mp4|
|12|س|assets/audio/seen.mp4|
|13|ش|assets/audio/sheen.mp4|
|14|ص|assets/audio/sad.mp4|
|15|ض|assets/audio/dad.mp4|
|16|ط|assets/audio/taa2.mp4|
|17|ظ|assets/audio/zaa.mp4|
|18|ع|assets/audio/ayn.mp4|
|19|غ|assets/audio/ghayn.mp4|
|20|ف|assets/audio/faa.mp4|
|21|ق|assets/audio/qaf.mp4|
|22|ك|assets/audio/kaf.mp4|
|23|ل|assets/audio/lam.mp4|
|24|م|assets/audio/meem.mp4|
|25|ن|assets/audio/noon.mp4|
|26|ه|assets/audio/haa2.mp4|
|27|و|assets/audio/waw.mp4|
|28|ي|assets/audio/yaa.mp4|

`ح` uses `haa.mp4`; `ه` uses `haa2.mp4`. Likewise, `ت` uses `taa.mp4`, while `ط` uses `taa2.mp4`. These are separate recordings, not aliases.

## Missing assets and build safety

The reported compilation error was caused by an absent `assets/audio/alif.mp4`, not by a platform-only library. Putting a missing static `require` inside a function or try/catch still fails Metro compilation.

`node scripts/prepare-assets.js`, automatically called by Expo config, now inspects the exact filenames read-only and generates `constants/letterSoundAssets.ts`. This external manifest contains static requires only for existing, nonempty recordings. Missing files do not prevent compilation; their letter cards remain visible and tapping them logs the full missing filename and displays a retry message. No substitute sound or silent placeholder is used in Letter Sounds.

After restoring/syncing the original MP4 files, restart Expo/Live Preview or run:

```sh
node scripts/prepare-assets.js
```

This regenerates the manifest and bundles the real recordings locally. All 28 nonempty, playable files must be present before releasing the app; compilation succeeding with missing audio does not mean those letters can play. The script does not download or fabricate recordings.

## Playback

- Expo AV plays the audio track from each bundled MP4; no video UI, TTS, downloads, or network calls are used.
- Tapping a new letter stops and unloads the previous sound before loading the next. Rapid taps are serialized and stale loads cannot start playback.
- The grid retains alphabet data order and displays each row right-to-left.
- Leaving Letter Sounds stops playback; the parent mute setting is respected.
- Runtime load/playback failures log the filename and error with an `[audio]` prefix and return safely.

## Asset preparation safety

The script prepares the icon, word data/illustrations, and external `constants/letterSoundAssets.ts` manifest. It never creates, writes, renames, moves, or deletes anything in `assets/audio/`, nor does it overwrite `constants/letterSounds.ts` or this document. A conflicting file named `assets/audio` is left untouched.

Separate letter-name, madd, and cheer recordings have not been supplied in this session. Those other activities retain their previously identified development silence in memory; they are not replaced by letter/fatha recordings. No MP3 placeholder files are generated. Their logical keys remain `name_01.mp3` … `name_28.mp3`, `madd_XX_a/u/i.mp3`, `cheer_success.mp3`, and `cheer_step.mp3`; supplying those recordings later requires a separate external registry integration.

## Checks

```sh
node --test scripts/prepare-assets.test.js
```

Regression tests cover unchanged audio contents, repeated preparation, empty registries, missing/conflicting audio folders, protected metadata/documentation, regeneration after restoring/removing fixture audio, and the exact alphabet mapping. Tests were added but cannot be run with the editor tools available in this session.

On a device, test all 28 recordings (especially ح/ه and ت/ط), rapid taps, leaving during loading/playback, and parent mute. Repeat in airplane mode before publishing.

## Files changed in this implementation

- `constants/letterSounds.ts` — exact 28-letter mapping.
- `constants/letterSoundAssets.ts` — generated, build-safe audio imports outside the audio folder.
- `services/audio.ts` — serialized playback, stopping/unloading, safe error logging.
- `hooks/useLetterSounds.ts` — screen playback state and cleanup.
- `components/feature/Sounds.tsx` — real-recording UI and errors.
- `components/feature/LetterGrid.tsx` — ordered RTL tiles and selection.
- `scripts/prepare-assets.js` — read-only audio inspection and external manifest generation.
- `scripts/prepare-assets.test.js` — preservation and missing-asset regression tests.
- `docs/AUDIO_FILES.md` — mapping, missing-file recovery, and changed-file list.
