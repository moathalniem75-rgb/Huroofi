# Huroofi Android release guide

## Status and limits

The app is implemented in React Native + Expo, with no backend, accounts, network requests, ads, analytics, purchases, or speech synthesis. Progress is stored only in AsyncStorage; drawn strokes exist only in React memory. The Cairo fonts are bundled from `@expo-google-fonts/cairo`, not downloaded at runtime. Images are bundled vector pictograms; they are not exact copies of the screenshot artwork. Tracing guides are child-friendly schematic paths and need a teacher's review. The photographed references do not provide original assets or exact measurements, so pixel-perfect equivalence cannot be certified.

Silent audio placeholders, 84 SVG image slots, a PNG icon, and the 28 × 3 word JSON are generated locally by `scripts/prepare-assets.js`. Existing audio and image replacements are preserved. This session cannot execute Gradle, inspect an AAB, or verify native permissions. Treat the release checks below as mandatory, not already passed. Expo Go and the browser development preview require development connectivity and can carry their own permissions; the offline/zero-permission requirement applies to your standalone release app.

## Prepare exported source

1. Export the complete source from OnSpace Download. Install Node LTS, a supported JDK (normally 17), Android SDK/build tools for API 36, and Android platform tools.
2. Install project dependencies. This implementation requires `expo-router`, `expo-font`, `@expo-google-fonts/cairo`, `expo-image`, `expo-av`, `react-native-svg`, `@react-native-async-storage/async-storage`, `@expo/vector-icons`, `expo-build-properties`, `@expo/config-plugins`, and `@mdi/js`. The builder installs detected dependencies; on an exported project use Expo-compatible versions through `npx expo install`, and install the Cairo/MDI data packages with your package manager if missing.
3. Run `node scripts/prepare-assets.js` and confirm 142 MP3 files in `assets/audio/`, `assets/audio/registry.ts`, `assets/data/letters.json`, 84 files in `assets/words/`, and `assets/images/icon.png`.
4. Replace all audio recordings using `docs/AUDIO_FILES.md`. The word images in the current UI are bundled SVG pictograms generated from `services/wordImages.ts`; to display custom artwork, create a static image registry and use it in that service. The SVG files/JSON are editable content slots, not a hot-reload content loader.
5. Confirm `com.shaimaa.huroofi` is your intended permanent application ID before first upload. Increase `android.versionCode` for every update. Confirm Cairo font licensing and include the font license in your distributed sources. MDI icons use Apache-2.0; include its license as well.
6. Run `npx expo-doctor` and `npx tsc --noEmit`. Fix any reported SDK/version incompatibility. Check Google Play's current target API requirement at https://support.google.com/googleplay/android-developer/answer/11926878 . Configuration requests compile/target 36 and minimum 24; upgrade the Expo SDK/build tooling if required by the current policy rather than assuming an old template meets it.

## Build a signed Android AAB

```sh
npx eas-cli login
npx eas-cli build:configure
npx eas-cli build --platform android --profile production
```

The included `eas.json` selects `app-bundle`. Let EAS securely create/manage your upload keystore, or provide your own through EAS credentials. Do not commit keystores or passwords. EAS build/submission tooling needs internet on the developer machine; the installed application does not. For a local EAS build use `npx eas-cli build --platform android --profile production --local` with the documented Android toolchain installed.

For permission inspection and local device tests:

```sh
npx expo prebuild --platform android --clean
cd android
./gradlew :app:assembleRelease :app:bundleRelease
```

Local Gradle release artifacts must use your upload signing configuration before publishing; a debug-signed bundle is not a production release. The custom config plugin must remain last in the plugin list. A clean prebuild recreates native files; keep manual native changes in config plugins.

## Verify ZERO permissions on the actual release artifacts

`android.permissions` is empty, `blockedPermissions` blocks common library additions, and `plugins/withZeroPermissions.js` adds manifest-merger `tools:node="removeAll"` directives for all permission element variants. The application disables Android backup so progress is not included in normal app backups. The source manifest contains removal directives; the final MERGED release manifest must contain no uses-permission elements. Never infer compliance from app.json alone.

```sh
# Set these paths for your build-tools installation and actual artifact.
$ANDROID_HOME/build-tools/36.0.0/aapt dump permissions android/app/build/outputs/apk/release/app-release.apk
# Alternative, using Android SDK command-line tools:
apkanalyzer manifest permissions android/app/build/outputs/apk/release/app-release.apk
# Inspect the processed/merged RELEASE manifest (path varies by Gradle version):
find android/app/build/intermediates -iname AndroidManifest.xml -print
```

`aapt` may print a package header; it must print NO `uses-permission` records. In the merged/packaged release manifest verify no `uses-permission`, `uses-permission-sdk-23`, or `uses-permission-sdk-m`. Check the final uploaded AAB too:

```sh
java -jar bundletool.jar dump manifest --bundle=app-release.aab --module=base
```

Inspect every module if the bundle has more than base. Verify no permission entries, `allowBackup=false`, portrait activities, target API, and minimum API. Generate a universal APK with bundletool (following its signing instructions) and run `aapt dump permissions` again. If any permission remains, STOP release; inspect the manifest merger report and correct the plugin/library configuration. Do not publish a claim of zero permissions until this passes.

## Device acceptance tests

- Install a standalone release APK, enable airplane mode before first launch, force-stop, relaunch, and verify all screens and local recordings work. Disable Wi-Fi as well.
- Test Android API 24 and a current Android device; check each sound, all 84 exercises, all 28 stations, quiz scoring, tracing, and Arabic layout on a 320px phone and tablet.
- Complete tasks, force-stop, relaunch, and verify best stars survive. A lower score must not reduce saved stars. Mute during a race: no subsequent stars save, and unmuting does not restore that race's eligibility.
- Check the parent gate with Arabic and English numerals. Cancel progress deletion and confirm data remains; confirm deletion and verify all categories reset immediately.
- Ensure drawings never appear in Files/Gallery. Ensure no unexpected permission prompt, outbound child link, network traffic, or crash. Test with no Arabic system TTS voice installed.
- Review the letter illustrations/paths with a qualified teacher. Replace silent files and remove temporary-recording notices before child distribution.

## Google Play upload

1. Create the app in Play Console using the final package name. Enroll in Play App Signing; retain the upload key securely.
2. Upload the signed AAB to Internal testing first, resolve warnings, then follow any account-specific closed-testing requirements before production access.
3. Use children ages 3–5 and 6–8 consistently. Declare no ads. Health declaration: not a health app / not applicable. Data safety: no data collected or shared, only after auditing the actual release and all included libraries.
4. Complete IARC according to the actual content: no violence, sexual content, gambling, drugs, strong language, user chat/sharing, location sharing, or purchases. Do not guess final ratings; IARC assigns them.
5. Provide an accessible hosted privacy-policy URL for Google Play (hosting is outside the application and does not add app internet access). Keep the in-app policy behind the parent gate. Use `constants/privacy.ts` as the Arabic text and the English policy in `docs/STORE_LISTING.md`.
6. Add a 512 × 512 store icon, 1024 × 500 feature graphic, and authentic phone/tablet screenshots from the standalone app. The generated app icon is a starting point, not a complete store asset pack.
7. Verify Families policy requirements and all listing claims against the final artifact. Submit for review; approval/Teacher Approved status is not guaranteed.
