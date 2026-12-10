const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const { deriveFontGuides } = require('./font-guide-geometry');

function findCairoBold() {
 const root = path.dirname(require.resolve('@expo-google-fonts/cairo'));
 const candidates = [path.join(root, '700Bold', 'Cairo_700Bold.ttf'), path.join(root, 'Cairo_700Bold.ttf')];
 for (const filename of candidates) if (fs.existsSync(filename)) return filename;
 const scan = dir => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
   const filename = path.join(dir, entry.name);
   if (entry.isFile() && entry.name === 'Cairo_700Bold.ttf') return filename;
   if (entry.isDirectory() && entry.name !== 'node_modules') { const found = scan(filename); if (found) return found; }
  }
  return null;
 };
 const found = scan(root);
 if (!found) throw new Error('Bundled Cairo_700Bold.ttf was not found');
 return found;
}
function loadRecognizer(root) {
 const ts = require('typescript');
 const source = fs.readFileSync(path.join(root, 'services', 'traceRecognition.ts'), 'utf8');
 const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
 const module = { exports: {} };
 vm.runInNewContext(js, { exports: module.exports, module, Math, Number }, { filename: 'traceRecognition.ts' });
 return module.exports;
}
function verifyFontGuides(guides, recognizer) {
 const checks = [];
 for (const id of [5, 6, 7, 26]) {
  const guide = guides[id];
  if (!guide || !guide.fontPath || !guide.fontDerived) throw new Error(`Missing font-derived guide ${id}`);
  if (guide.dots.length !== ([5,7].includes(id) ? 1 : 0)) throw new Error(`Incorrect dot count for ${id}`);
  if (id === 26 && recognizer.pointDistance(guide.strokes[0][0], guide.strokes[0].at(-1)) > .001) {
   throw new Error('Heh does not close at its starting point');
  }
  if (id !== 26 && guide.strokes[0][0].y >= guide.strokes[0].at(-1).y) throw new Error('Body must start at the head');
  for (const mode of [0, 1]) for (const jitter of [0, 8]) {
   const state = recognizer.createTraceState();
   const settings = recognizer.traceSettings(true, mode);
   for (const step of guide.steps) {
    recognizer.beginTrace(state);
    step.forEach((point, index) => recognizer.moveTrace(state, guide.steps, {
     x: point.x + (index % 2 ? jitter : -jitter), y: point.y + (index % 3 ? jitter / 2 : -jitter / 2),
    }, settings));
    recognizer.endTrace(state, guide.steps);
   }
   if (!state.done || recognizer.coveredTargets(state, guide.steps) !== guide.targets.length) {
    throw new Error(`Trace failed: ${id}, mode ${mode}, jitter ${jitter}`);
   }
  }
  if (guide.dots.length) {
   const state = recognizer.createTraceState();
   recognizer.beginTrace(state);
   guide.strokes[0].forEach(p => recognizer.moveTrace(state, guide.steps, p, recognizer.traceSettings(true, 0)));
   guide.dots.forEach(p => recognizer.moveTrace(state, guide.steps, p, recognizer.traceSettings(true, 0)));
   // No finger lift means the separate dot step MUST NOT be accepted.
   if (state.step !== 0 || state.done) throw new Error('Dot accepted without lifting');
  }
  checks.push({ id, letter: { 5: 'ج', 6: 'ح', 7: 'خ', 26: 'ه' }[id], exactTrace: true, childJitterTrace: true, bothModes: true });
 }
 const body = JSON.stringify(guides[6].strokes);
 if (JSON.stringify(guides[5].strokes) !== body || JSON.stringify(guides[7].strokes) !== body) {
  throw new Error('Jeem/haa/khaa must use exactly the same font body');
 }
 return checks;
}
function generateFontGuides(root = path.resolve(__dirname, '..'), { strict = false } = {}) {
 const output = path.join(root, 'constants', 'fontDrawingGuides.json');
 try {
  const fontFile = findCairoBold(), buffer = fs.readFileSync(fontFile);
  const sourceHash = crypto.createHash('sha256').update(buffer)
   .update(fs.readFileSync(__filename)).update(fs.readFileSync(require.resolve('./font-guide-geometry')))
   .update(fs.readFileSync(path.join(root, 'services', 'traceRecognition.ts'))).digest('hex');
  if (fs.existsSync(output)) {
   const previous = JSON.parse(fs.readFileSync(output, 'utf8'));
   if (previous.sourceHash === sourceHash && previous.checks?.length === 4 && !previous.error) return previous;
  }
  const guides = deriveFontGuides(buffer), checks = verifyFontGuides(guides, loadRecognizer(root));
  const result = { font: 'Cairo_700Bold', sourceHash, guides, checks };
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, JSON.stringify(result));
  for (const check of checks) console.info(`[drawing] Cairo ${check.letter}: exact and ±8-unit child traces PASS in both modes.`);
  return result;
 } catch (error) {
  if (strict) throw error;
  // Missing optional packages during Expo's dependency bootstrap must not
  // break the other screens or revive an incorrect hand-placed guide.
  const result = { font: 'Cairo_700Bold', sourceHash: '', guides: {}, checks: [], error: String(error.message || error) };
  fs.mkdirSync(path.dirname(output), { recursive: true });
  const json = JSON.stringify(result);
  if (!fs.existsSync(output) || fs.readFileSync(output, 'utf8') !== json) fs.writeFileSync(output, json);
  console.warn('[drawing] Font-guide generation needs attention:', result.error);
  return result;
 }
}
module.exports = { findCairoBold, loadRecognizer, verifyFontGuides, generateFontGuides };
if (require.main === module) generateFontGuides(undefined, { strict: true });
