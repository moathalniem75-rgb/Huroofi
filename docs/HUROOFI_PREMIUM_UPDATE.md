# Huroofi — illustration and font-tracing update

No files in `assets/audio/` were edited, renamed, moved, deleted, or generated. Playback logic, permissions, progress storage, navigation locks, and other games were not changed.

## 1. All home section covers

- Replaced all six covers with locally authored modern flat-vector illustrations: exercises/book + magnifier; sounds/headphones; race/car + finish flag; madd/book + extended sound wave; Jordan/accurate flag with seven-point star; drawing/pencil + paper.
- One square cream canvas, harmonious palette, consistent restrained shapes, no text, faces, or decorative unrelated objects.
- Home thumbnails all use the same 96×96 size, corner radius, image fitting and card layout.
- Changed: `assets/illustrations/artwork.json`, `components/feature/Home.tsx`.

## 2. Every letter exercise image

- Replaced every word illustration, including repeated words across all 84 questions. All subjects are centered on the same plain cream square canvas.
- Natural animal proportions; no smiling objects, exaggerated expressions or reuse of a dog as a hyena or horse as a gazelle.
- Preserved beginning/middle/end questions as selected by the user.
- Replaced abstract/non-object words: اثنان → مثقاب; حرث → محراث; حظ → محفظة. The wallet question is correctly graded as middle, because ظ occurs in the middle of محفظة. The exported word data uses the same answer.
- Changed: `assets/illustrations/artwork.json`, `components/feature/ExerciseQuestion.tsx`, `services/letters.ts`, `scripts/prepare-assets.js`.
- Existing `services/illustrations.ts`, `services/wordImages.ts` and `hooks/useSectionCovers.ts` continue matching by normalized Arabic word and rendering bundled SVG through expo-image; they did not need changes.
- Image generation was unavailable in this session; these are directly authored SVG vectors rather than AI-generated raster illustrations.

## 3. ج، ح، خ، ه — actual-font guide extraction

- The generator locates the exact `Cairo_700Bold.ttf` already bundled by the UI.
- A build-time TrueType parser handles cmap, loca, glyf, simple/composite glyphs and quadratic outlines without another font or a network request.
- Body points for ج/ح/خ come from a rasterized/thinned medial centerline of the actual ح glyph. That body is shared exactly. Jeem/khaa dot centroids come from their own detached glyph contours, and form separate final touch steps.
- Heh points are derived from intersections of its real inner and outer loop contours; the stroke closes at its starting point.
- Arc-length resampling distributes points at approximately 14 canvas units. Display shows the same glyph outline behind numbered points. A gold ring marks 1. The loop's coincident final target returns to 1 without overlapping labels.
- Guidance and recognition use the same targets. The four font-derived letters allow 26 units in guided mode, 24 in free mode and 18 for a dot; other letters retain their previous tolerance values.
- The canvas remains locked only during drawing, as before. A missing/invalid font guide is clearly reported instead of falling back to incorrect handwritten points.
- Build-time files: `app.config.js`, `scripts/font-guide-geometry.js`, `scripts/generate-font-guides.js`, `constants/fontDrawingGuides.json`.
- Drawing/recognition files: `services/drawing.ts`, `services/traceRecognition.ts`, `hooks/useDrawing.ts`, `components/feature/Drawing.tsx`.
- Live Preview fallback: `services/fontDrawingGuides.ts`, `services/fontFile.ts`, `services/fontFile.native.ts`, `services/fontFile.web.ts`, `hooks/useFontDrawingGuides.ts`. If Expo config has not restarted, the app reads the same bundled Cairo font and derives/checks the guides locally on first use. An in-memory cache prevents repeated extraction. Native uses app-private asset reading; web reads only the app-served bundled font, with no external font endpoint.

## Tests and verification status

- `scripts/generate-font-guides.js` runs exact traces and ±8-unit jitter traces for each of the four actual-font guides, in both modes, using the same pure recognizer as the drawing hook. Generation writes a guide only after those checks pass; it records results in `constants/fontDrawingGuides.json` and logs one PASS per letter.
- Separate final dot steps, shared body, closed heh loop, spacing, incorrect strokes and deterministic generation are covered by `scripts/font-guides.test.js`.
- Existing illustration tests were updated in `scripts/huroofi-fixes.test.js`. Audio-preservation tests remain in `scripts/prepare-assets.test.js`.
- The local Live Preview fallback also runs exact and child-jitter traces for all four guides in both modes, with the same recognizer, before exposing those guides to the drawing screen.
- This editing environment has no shell/test-execution tool. Tests were added and configured to run at font-generation/build time and local first-use generation, but their execution was not verified during this session. Do not interpret this document as confirmation of a completed physical-device tracing test.

Run locally:

```sh
node scripts/generate-font-guides.js
node --test scripts/prepare-assets.test.js scripts/huroofi-fixes.test.js scripts/font-guides.test.js
```

Expected: four `[drawing] Cairo … PASS` lines, nonempty guides/checks in the generated JSON, and all Node tests passing. Reopen Expo after generation. Verify tracing on Android with each body, a finger lift, then the appropriate dot.
