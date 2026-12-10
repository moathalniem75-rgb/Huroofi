# Bundled letter recordings

Letter Sounds uses the exact mapping in `constants/letterSounds.ts`. Recordings stay in `assets/audio/` with their original filenames. The empty/legacy `assets/audio/registry.ts` is not used by playback and is not modified.

| Order | Letter | Bundled recording |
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

## Playback

- Expo AV plays the audio track from the bundled MP4; no video UI, TTS, downloads, or network requests are used.
- Tapping a new letter stops and unloads the previous recording before loading the next. Rapid taps are serialized and stale loads cannot start playback.
- Leaving Letter Sounds stops playback; the parent mute setting is respected.
- Runtime loading/playback failures log the filename and error with an `[audio]` prefix, return safely, and show a retry message on the screen. Letter Sounds never substitutes a different letter or silence for a failed recording.
- All 28 files must remain present for Metro to bundle the app. Runtime error handling cannot make a deleted static build asset available.

## Asset preparation safety

`node scripts/prepare-assets.js` (also called by Expo config) prepares only the icon, word data, and word illustrations. It does not create, write, rename, move, or delete anything in `assets/audio/`, and no longer overwrites this document or the external sound mapping.

Separate letter-name, madd, and cheer recordings have not been supplied in this session. Those other activities retain their existing explicitly identified development silence in memory; they are not replaced by the letter/fatha recordings. No MP3 placeholder files are generated. Their old logical keys remain `name_01.mp3` … `name_28.mp3`, `madd_XX_a/u/i.mp3`, `cheer_success.mp3`, and `cheer_step.mp3`; supplying those files later will require a separate external registry integration.

## Checks

Run the preservation and mapping regression tests locally:

```sh
node --test scripts/prepare-assets.test.js
```

Tests cover unchanged audio contents, repeated script runs, an empty registry, a missing audio folder, a conflicting GitHub file, protected documentation/mapping, and the exact 28-letter mapping. Tests were added but cannot be executed from the editor tools in this session.

On a device, test all 28 recordings (especially ح/ه and ت/ط), rapidly alternate letters, navigate away during loading/playback, and toggle mute. Repeat in airplane mode before publishing.
