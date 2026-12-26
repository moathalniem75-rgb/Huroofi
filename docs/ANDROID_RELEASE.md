# Huroofi Android release guide

## Current setup

See [HUROOFI_AUDIO_CACHE.md](./HUROOFI_AUDIO_CACHE.md) for the current permission policy, audio cache architecture, privacy implications, regression tests and native acceptance checklist. It supersedes the old zero-permission/no-network release instructions.

Huroofi keeps its existing name, package `com.shaimaa.huroofi`, version, portrait orientation, bundled fonts/images/audio, games and navigation. Progress uses private AsyncStorage; drawings stay in memory. The app now preloads publisher-owned GitHub recordings into private internal storage using a two-worker queue while the app is active. Bundled recordings remain available offline. There are no accounts, ads, analytics, purchases, recording, external storage access, notification requests or background-media services.

The release manifest must retain **INTERNET, ACCESS_NETWORK_STATE and MODIFY_AUDIO_SETTINGS**. AndroidX may additionally include the own-app signature permission `com.shaimaa.huroofi.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`. Every other permission must be blocked or reviewed; the release build audit fails on any permission outside this allowlist. The historically named `withZeroPermissions` plugin now uses targeted removal rather than removeAll. Keep it last. Android backup remains disabled.

No native build, AAB inspection, real-device test or regression test execution has been performed in this editor. Source configuration is not evidence of final Play compliance; all release checks remain mandatory.

## Prepare exported source

1. Export complete source from OnSpace Download. Install Node LTS, JDK/Android SDK versions supported by your existing Expo SDK and build tools for the project's API target.
2. Install existing dependencies with Expo-compatible versions. No dependency upgrade/removal is part of this update. Confirm `expo-av`, `expo-file-system`, `expo-font`, bundled Cairo fonts and config plugins resolve.
3. Run the existing asset preparation scripts. They preserve supplied recordings; inspect generated manifests for missing audio, especially the intentionally absent Alif Madd syllables. Do not replace recordings with guessed sounds.
4. Run `npx expo-doctor`, `npx tsc --noEmit` and the three focused tests described in HUROOFI_AUDIO_CACHE.md. Check the current Play target API requirement rather than assuming source settings alone meet it.
5. Keep the existing application ID and signing configuration. Before publishing a future update, manage versionCode through the normal release process; this task has not changed it. Confirm font/icon/media licenses.

## Build and inspect a signed AAB

```sh
npx eas-cli build --platform android --profile production
```

The existing `eas.json` uses app-bundle. Use EAS-managed credentials or your existing upload key; do not commit secrets. For local native verification on exported source:

```sh
npx expo prebuild --platform android --clean
cd android
./gradlew :app:assembleRelease :app:bundleRelease
cd ..
```

A clean prebuild applies the config plugins, including the release permission audit. Debug-signed artifacts are not production releases. Inspect the merged manifest and final AAB using `scripts/verify-android-permissions.js`, bundletool and apkanalyzer as documented in HUROOFI_AUDIO_CACHE.md. Inspect every AAB module if there is more than base. Review merger reports, release dependency trees and unnecessary services. No full transitive SDK audit has been performed here.

## Device acceptance

Run the full cache/playback checklist in HUROOFI_AUDIO_CACHE.md, including airplane mode with Wi-Fi off after caching, cold launch offline using bundled recordings, interrupted downloads, 404, corruption, low disk space, rapid taps, mute, navigation, screen lock and Android API 24/36. Confirm no permission prompt, overlapping/late playback, SecurityException or Activity crash. Test the unchanged missing-letter game, race, drawing guides, Madd, flag, parent gate and saved progress on phone/tablet. Review illustrations and tracing with a qualified teacher before distribution.

## Play Console

Upload the signed AAB to Internal testing first. Accurately complete Target Audience, Ads, IARC, Data Safety and privacy-policy fields using the actual release and all SDKs. A public audio host receives connection IP/request metadata; do not declare unconditionally “no data collected/shared” without reviewing GitHub/CDN processing and current Play definitions. Host an accessible privacy policy consistent with `constants/privacy.ts` and `docs/STORE_LISTING.md`. Use authentic screenshots, store icon and feature graphic. Families/Teacher Approved acceptance is determined by Google, not guaranteed by this setup.
