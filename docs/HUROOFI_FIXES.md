# Huroofi — requested fixes and changed files

No recordings, filenames, or registry in `assets/audio/` were changed. Audio services and mappings were left unchanged. All illustrations are bundled, hand-drawn, colorful storybook SVG artwork; no internet, permissions, or AI service is needed at runtime.

## 1. Letter Exercises: illustrations for every exercise
- `assets/illustrations/artwork.json`: original matching artwork for every one of the 84 exercise words, using one shared palette, rounded cartoon outlines, soft backgrounds, and expressive characters. Repeated words share the same image. Camel, fox, lion, pomegranate, onion, cage, hyena, and ant now match the actual Arabic words rather than generic old icon names.
- `services/illustrations.ts`: offline SVG renderer, Arabic diacritic normalization, cached image sources, and cross-platform SVG references.
- `services/wordImages.ts`: selects images by the Arabic word.
- `components/feature/ExerciseQuestion.tsx`: removes the special-case rabbit so every exercise uses the same style.
- `scripts/prepare-assets.js`: generated word SVGs use the same artwork as the UI, replacing old pictograms. Its audio-folder read-only policy is unchanged.

## 2. Letter Sounds: remove “صوت الفتحة” from cards
- `components/feature/LetterGrid.tsx`: removes this visible label and updates the card accessibility description. Letters, vowel marks, alphabet ordering, tap handlers, and sound playback are unchanged. Non-sound grids retain their letter-name labels.

## 3. Drawing: freeze the page while a finger is down
- `hooks/useDrawingLock.ts`: transient native navigation-gesture lock, back-action interception, Android hardware-back guard, and web touch/wheel/overscroll protection with cleanup.
- `components/ui/Kit.tsx`: optional scrolling/navigation locks; keeps the page and canvas mounted while disabling scrolling, bounce, and the header back button.
- `components/feature/Drawing.tsx`: immediate touch lock, responder capture, no responder stealing, web touch-action protection, and release/cancel cleanup; other drawing controls and the letter picker are disabled only during the stroke.

## 4. Drawing: ج، ح، خ، ه، س guides and recognition
- `services/drawing.ts`: smooth guides beginning on the right, a proper jeem/haa/khaa body, jeem dot inside the lower bowl below the head, khaa dot above the head, three seen teeth, and a clean closed isolated ه loop. Unrequested letter shapes (including ش) are retained. Adds ordered body/dot steps and a pure target-recognition helper.
- `hooks/useDrawing.ts`: follows the ordered targets, preserves interrupted-stroke progress, requires a finger lift between distinct strokes and dots, interpolates rapid movement, accepts precise dot taps, and prevents duplicate star awards.
- `components/feature/Drawing.tsx`: renders the revised numbered guide points.

## 5. Home section covers
- `assets/illustrations/artwork.json`: six distinct covers for exercises, sounds, race, madd, Jordan flag, and drawing, sharing the exercise artwork style. The flag cover has a seven-point white star.
- `services/illustrations.ts`: cached offline cover sources.
- `hooks/useSectionCovers.ts`: cover data for the home UI.
- `components/feature/Home.tsx`: displays each cover with `expo-image` in the existing section card. Routes, titles, progress, shortcuts, and audio are unchanged.

## 6. Jordan Flag explanations
- `services/flag.ts`: explicitly explains “السبع المثاني” as the seven verses of Al-Fatiha and preserves all requested historical meanings.
- `components/feature/Flag.tsx`: readable Arabic explanations on part/color selection, plus all five explanations after quiz completion. Quiz questions, scoring, and progress are unchanged.

## Regression checks
- `scripts/huroofi-fixes.test.js`: coverage of all 84 words and all six covers, local SVG references/path data, seven-point flag star, corrected drawing-guide direction/dot locations, and faithful tracing in both modes.
- Existing audio-preservation checks remain in `scripts/prepare-assets.test.js`.

Run locally:

```sh
node --test scripts/prepare-assets.test.js scripts/huroofi-fixes.test.js
```

Tests have been added but could not be executed in this editor session. On a device, verify scroll/back locks release on both normal finger lift and touch cancellation; trace the five corrected letters body-first and tap each letter dot separately. Verify sound playback is unchanged.
