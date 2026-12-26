# Huroofi permissions, audio cache and release verification

## Implementation and limits

This update keeps the existing name, application ID `com.shaimaa.huroofi`, version, portrait orientation, UI, letter tracing, navigation, games, bundled audio files and existing dependencies. No backend, ads, analytics, tracking, notification API, recording API, foreground service, exact alarm or background-media feature was added. Existing `expo-av` remains the playback library; its config plugin disables microphone permissions. Existing `expo-file-system` provides private storage using the Expo SDK's compatible root API. No library was removed or upgraded.

This editor cannot run Gradle, inspect a built AAB or use an Android device. **No native manifest test, regression test execution or airplane-mode playback test has been performed here.** The release build audit and tests below are provided, not reported as already passing. Google Play Families approval is not guaranteed by source configuration.

## Intended final Android permissions

| Permission | Reason | User prompt |
|---|---|---|
|`android.permission.INTERNET`|HTTPS downloads of publisher-owned audio from GitHub|None (normal permission)|
|`android.permission.ACCESS_NETWORK_STATE`|Compatibility with the ExoPlayer networking/bandwidth observer used by expo-av|None (normal permission)|
|`android.permission.MODIFY_AUDIO_SETTINGS`|Safe native audio routing/mode handling|None (normal permission)|
|`com.shaimaa.huroofi.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`, if AndroidX adds it|Own-app signature protection for non-exported dynamic receivers|None; not a sensor or tracking permission|

AudioFocus itself does not require a separate dangerous permission. Playback is foreground-only; background prefetch means nonblocking JavaScript work while the app is active, **not** an Android background/foreground service. Downloads and players stop when the app becomes inactive/backgrounded and prefetch resumes on foregrounding. No notification permission is requested, so denied POST_NOTIFICATIONS cannot affect playback.

`constants/androidPermissionPolicy.json` is the shared permission policy. `app.json` explicitly retains the three normal permissions. `app.config.js` applies the full blocked list. The historically named `plugins/withZeroPermissions.js` now inserts named `tools:node="remove"` directives for all three uses-permission variants; it does not use removeAll or strip core playback/network permissions. Camera, microphone, precise/coarse/background location, contacts/accounts, phone/SMS, Bluetooth, nearby Wi-Fi, advertising/AdServices IDs, billing, external storage/media, notifications, sensor/activity/health, background services and exact alarms remain blocked.

Unknown/new permissions, including future health permissions or SDK-specific tracking permissions, are not blindly removed: a release packaging audit rejects every permission outside the reviewed allowlist. The Android Components artifact provider supplies the actual merged release manifest to `verifyHuroofiReleasePermissions` (variant name changes if flavors exist). The audit is a dependency of release assemble/package/bundle tasks and checks backup remains disabled. An unexpected permission must be investigated before release; do not weaken the allowlist to make a build pass. Debug/Expo Go permissions are not the standalone release manifest.

## Audio behavior

- Catalog: **28 original letter sounds + 81 existing Madd syllables + `drawing_success..mp4` = 110 recordings**, from `https://raw.githubusercontent.com/moathalniem75-rgb/Huroofi/main/assets/audio/`.
- Filename spellings and original mappings are preserved, including `hha_aa..mp4`, `zaa_aa.mp4` and `ha._ee.mp4`. No Alif Madd recording exists in the supplied mapping; none is invented or downloaded under guessed names.
- Startup prioritizes the saved active letter, the first six letters, that active letter's available Madd syllables and the existing success sound; then it queues the remaining files. Active-letter taps can promote a pending job.
- The shared queue has **two simultaneous downloads maximum**, deduplicates in-flight work, and skips a cache entry only after validating it.
- Files live in `documentDirectory/huroofi-audio-cache-v1/`, Android's internal app-private storage, to survive OS temporary-cache eviction. No external storage, gallery, microphone, permission prompt, authentication token, advertising ID or child progress is used.
- Each transfer uses a unique `.part` file, 15-second timeout, maximum 2 MB per file and at most three attempts with 600 ms / 1200 ms backoff. 404 and other permanent 4xx failures are not retried; 408/429 and temporary network errors have bounded retries. Files left by a terminated process are cleaned at initialization.
- Before promotion: require HTTP 200, complete MP4 top-level atom boundaries containing `ftyp`, `mdat` and `moov`, content-length equality when supplied, and MD5 consistency. Only then move the media and atomically move its JSON commit marker. Cached reads require matching size and MD5 plus MP4 structure. Interrupted commits, truncated files, HTML errors and modified cache entries are never served as valid cache entries.
- On a letter/Madd/success tap: **valid private cache → unchanged bundled recording → silent unavailable result**. Taps do not wait for a download and never initiate streaming. A missing local entry is queued for prefetch. This retains first-launch airplane-mode support for existing bundled recordings and avoids extra uncontrolled network/player work.
- Racing's newer root-level bundled letter recordings remain on their existing mapping; caching originals does not substitute them. Other game behavior remains unchanged.
- Lazy native audio import and playback-mode initialization are guarded. Initialization, loading, play/stop/unload, AudioFocus bridge rejections, disk errors, HTTP failures, missing files and lifecycle cancellation resolve safely. Existing latest-tap generation checks and player serialization remain in place. Native OS/library defects still require the device acceptance tests below; JavaScript catches cannot certify an Activity will never crash.
- Uninstalling or Android Settings → Clear storage removes the private audio cache. Parent progress reset still resets progress only, not audio downloads. Android app backup remains disabled. Bundled assets are not overwritten.

## Privacy / Families / Data Safety

The app now makes real network requests. `constants/privacy.ts` and the store policy describe GitHub hosting rather than claiming there are no requests. The application does not upload progress, drawings, names or accounts and adds no tracking SDK. **GitHub/CDN receives the connection IP address and ordinary request metadata (including requested filenames); it may retain access logs under its own policy.** Do not publish an unconditional “no data collected/shared” Data Safety answer without reviewing the publisher's hosting arrangement, current GitHub privacy/retention practices, actual release traffic and Play's definitions. Public availability of the repository does not by itself establish child-directed service compliance. Review https://support.google.com/googleplay/android-developer/answer/9893335?hl=en and https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement .

## Verification on exported source

```sh
npx tsc --noEmit
node --test scripts/audio-cache.test.js scripts/android-permissions.test.js scripts/audio-runtime.test.js
npx expo prebuild --platform android --clean
cd android
./gradlew :app:assembleRelease :app:bundleRelease
cd ..
```

Use the existing signing configuration. Inspect the Gradle task output for the permission audit; a clean prebuild is necessary to apply config-plugin changes. The merged manifest path varies by Android Gradle plugin version:

```sh
find android/app/build/intermediates -iname AndroidManifest.xml -print
node scripts/verify-android-permissions.js <actual-merged-release-AndroidManifest.xml>
# Verify the final AAB too, including every module if more than base exists:
java -jar bundletool.jar dump manifest --bundle=android/app/build/outputs/bundle/release/app-release.aab --module=base > release-manifest.xml
node scripts/verify-android-permissions.js release-manifest.xml
# Independent packaged APK cross-check:
apkanalyzer manifest permissions android/app/build/outputs/apk/release/app-release.apk
```

Do not run the verifier on a source/debug manifest. Verify INTERNET, ACCESS_NETWORK_STATE and MODIFY_AUDIO_SETTINGS are present, no blocked/unknown permissions exist, no unnecessary foreground services are present, and backup remains false. Inspect the merger report and resolved release dependency tree; no full transitive/native SDK inventory was available in this editor. A manifest allowlist alone is not an ad/analytics SDK audit.

## Required real-device checks (not yet performed)

1. Install a signed standalone release APK, not Expo Go. Launch with internet, allow startup preload to finish, and verify cache files/commit markers using Android Studio Device Explorer or a suitably debuggable test build. Confirm network traffic is limited to the audio host with no identifiers/progress uploads.
2. Enable airplane mode **and disable Wi-Fi**, force-stop, relaunch and tap every cached letter, all supplied Madd syllables and drawing success. Verify playback is local with no prompts, no errors and no crash. Test all screens, including the unchanged missing-letter game and race.
3. Start an uncached download and interrupt connectivity. Reopen offline: partial files must not play; bundled recordings must still work. Restore connectivity and verify subsequent bounded prefetch fills missing cache entries.
4. Test first launch offline, 404, denied notifications, rapid repeated taps, mute while loading/playing, navigation away, Home button, screen lock and foreground resume. Confirm no overlapping sounds, background playback or post-navigation late playback.
5. Test low disk space/unavailable cache and deliberately corrupt a test cache entry (including same-size modification). It must be rejected; bundled fallback still works. No external storage prompt should appear.
6. Use API 24 and current Android API 36 devices/emulators. Inspect `adb logcat` for `SecurityException`, AudioFocus, ExoPlayer, filesystem and Activity crashes. Review API/SDK compatibility with Expo Doctor. Stop release if any native failure or unexpected library permission remains.
