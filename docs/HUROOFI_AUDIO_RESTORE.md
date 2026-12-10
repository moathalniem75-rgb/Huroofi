# Letter Sounds — empty manifest repair

## Exact source failure

Before this repair, `constants/letterSoundAssets.ts:3` was:

```ts
export const letterSoundAssets: Readonly<Record<string, (() => number) | undefined>> = {};
```

It exported no local audio loaders. Consequently, `constants/letterSounds.ts:14` obtained `undefined` for every file, and the existing exception at `constants/letterSounds.ts:16` ran before `Audio.Sound.createAsync` could be called:

```ts
throw new Error(`Missing or empty recording: assets/audio/${file}. Restore the file and restart Expo or run node scripts/prepare-assets.js.`);
```

This message incorrectly implied missing recordings when the actual missing item was the generated loader entry. It is a concrete source-level playback blocker for all 28 letters, even when the recording files themselves are valid.

## Review of the eight previous edits

Reviewed the native/web font readers, pure byte helper, font-guide service, geometry parser, compatibility tests, font-guide tests, and launch-fix documentation. Their filesystem import, Buffer removal, and deferred font loading are not in the Letter Sounds playback dependency path:

`Sounds -> useLetterSounds -> services/audio.ts -> constants/letterSounds.ts -> constants/letterSoundAssets.ts`

None of those eight edited files changed audio playback directly. There is no device log or historical generated-file diff establishing when the manifest became empty, so this repair does not attribute the empty manifest to any specific font edit. `app.config.js` automatically calls `prepareAssets`, whose existing audio manifest generator could write an empty map when no recordings were visible during asset preparation. That destructive all-empty replacement is now guarded.

## Files changed

- `constants/letterSoundAssets.ts`: restores all 28 explicit, literal `require('../assets/audio/<exact filename>.mp4')` loaders in Arabic alphabet order. Existing expo-av playback receives these local numeric asset modules; no remote URI, filesystem reader, or Buffer is needed.
- `scripts/prepare-assets.js`: preserves an already populated audio manifest if an asset-preparation run sees zero usable recordings. An initially empty project still omits unavailable asset paths. This guard avoids silently disabling all sounds during a transient asset-access/bootstrap issue. If recordings are deliberately deleted, their entries must be removed explicitly before building; the guard does not manufacture missing files.
- `scripts/prepare-assets.test.js`: updates the all-empty regression and adds a temporary-unavailable-folder test for a populated 28-recording manifest. All writes/moves/deletes in tests apply only to disposable temporary fixtures.
- `scripts/letter-sounds.test.js`: tests exact filenames, deferred literal requires, all 28 expo-av requests, the old empty-map failure, stop-before-next-play, rapid taps, parent mute, and independence from the font reader. Player/asset-ID fixtures verify API contracts, not audible device output.
- `docs/HUROOFI_AUDIO_RESTORE.md`: diagnosis and verification status.

Unchanged: all eight font-fix files, `services/audio.ts`, the sounds hook/UI, progress/mute settings, artwork, and every file in `assets/audio/` including its registry. Existing serialized stop/unload/load/play handling is retained. No permissions or native dependencies are added.

## Verification limitations

Source inspection identified the empty manifest directly. This editing environment has no shell or phone-preview runtime, so the added tests and audible playback could not be executed here.

On exported source with dependencies installed:

```sh
node --test scripts/letter-sounds.test.js scripts/prepare-assets.test.js scripts/font-file-compat.test.js
npx tsc --noEmit
```

Reload the OnSpace phone preview to fetch the repaired bundle, ensure parent mute is off, and tap letters from Alif through Yaa. Check rapid taps do not overlap. The tests check real recording filenames/sizes read-only; they never modify the user's audio files.
