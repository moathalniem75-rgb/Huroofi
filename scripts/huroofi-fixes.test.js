const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const artwork = require('../assets/illustrations/artwork.json');
const root = path.resolve(__dirname, '..');

// Run: node --test scripts/prepare-assets.test.js scripts/huroofi-fixes.test.js scripts/font-guides.test.js
// Fail rather than silently test old hand-made or empty font guides.
require('./generate-font-guides').generateFontGuides(root, { strict: true });
function loadService(filename) {
  const source = fs.readFileSync(path.join(root, filename), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const result = { exports: {} };
  const resolveImport = name => {
    const file = name.startsWith('@/') ? path.join(root, name.slice(2)) : path.resolve(path.dirname(path.join(root, filename)), name);
    if (file.endsWith('.json')) return JSON.parse(fs.readFileSync(file, 'utf8'));
    return loadService(path.relative(root, `${file}.ts`));
  };
  vm.runInNewContext(js, { exports: result.exports, module: result, require: resolveImport });
  return result.exports;
}

const letters = loadService('services/letters.ts');
const drawing = loadService('services/drawing.ts');

test('all 84 exercise words have matching single-subject flat-vector artwork', () => {
  const words = letters.letters.flatMap(letter => letter.words);
  assert.equal(words.length, 84);
  for (const word of words) {
    const key = word.text.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
    assert.ok(artwork.words[key]?.length, `Missing illustration for ${word.text}`);
  }
  // Content is selected by Arabic word, not misleading old icon names.
  assert.notEqual(artwork.words['جمل'], artwork.words['حصان']);
  assert.notEqual(artwork.words['ثعلب'], artwork.words['كلب']);
  assert.notEqual(artwork.words['رمان'], artwork.words['عنب']);
  assert.notEqual(artwork.words['بصل'], artwork.words['خضار']);
  assert.notEqual(artwork.words['قفص'], artwork.words['طائر']);
});

test('every home section has a distinct cover using the same SVG template', () => {
  assert.equal(Object.keys(artwork.covers).length, letters.sections.length);
  for (const section of letters.sections) assert.ok(artwork.covers[section.route]);
  assert.equal(new Set(Object.values(artwork.covers)).size, 6);
  assert.ok(artwork.template.includes('{{defs}}'));
  assert.ok(artwork.template.includes('{{art}}'));
});

test('illustration references resolve locally, with valid numeric SVG path data', () => {
  const ids = new Set([...artwork.defs.matchAll(/id='([^']+)'/g)].map(match => match[1]));
  const fragments = [artwork.defs, ...Object.values(artwork.words), ...Object.values(artwork.covers)];
  for (const fragment of fragments) {
    assert.equal(/<(image|script|foreignObject)\b/.test(fragment), false);
    for (const ref of fragment.matchAll(/href='#([^']+)'/g)) assert.ok(ids.has(ref[1]), ref[1]);
    for (const entry of fragment.matchAll(/\bd='([^']+)'/g)) {
      assert.equal(/[^MmLlHhVvCcSsQqTtAaZz0-9.,+\-\s]/.test(entry[1]), false, entry[1]);
    }
  }
  const polygon = artwork.covers.flag.match(/polygon points='([^']+)'/)[1].trim().split(/\s+/);
  assert.equal(polygon.length, 14, 'Jordan star has seven outer points and seven inner points');
});

test('corrected letters start on the right; jeem/khaa dots are below/above the head', () => {
  for (const id of [5, 6, 7, 12, 26]) {
    const guide = drawing.getGuide(id);
    assert.ok(guide.strokes[0][0].x > guide.strokes[0][1].x);
    for (const point of guide.targets) {
      assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y));
      assert.ok(point.x > 10 && point.x < 290 && point.y > 10 && point.y < 290);
    }
  }
  const jeem = drawing.getGuide(5), haa = drawing.getGuide(6), khaa = drawing.getGuide(7);
  assert.equal(haa.dots.length, 0);
  assert.equal(jeem.dots.length, 1);
  assert.equal(khaa.dots.length, 1);
  assert.equal(jeem.fontDerived, true);
  assert.equal(khaa.fontDerived, true);
  assert.equal(JSON.stringify(jeem.strokes), JSON.stringify(haa.strokes));
  assert.equal(JSON.stringify(khaa.strokes), JSON.stringify(haa.strokes));
  assert.ok(jeem.dots[0].y > jeem.strokes[0][0].y);
  assert.ok(khaa.dots[0].y < Math.min(...khaa.strokes[0].map(point => point.y)));
  const loop = drawing.getGuide(26).strokes[0];
  assert.ok(drawing.distance(loop[0], loop[loop.length - 1]) < 1);
});

test('faithful traces complete body first and each dot separately in both modes', () => {
  for (const id of [5, 6, 7, 12, 26]) {
    const guide = drawing.getGuide(id);
    for (const tolerance of guide.fontDerived ? [26, 24] : [22, 20]) {
      for (const step of guide.steps) {
        let next = 0;
        for (const point of step) next = drawing.advanceDrawingTarget(step, next, point, step.length === 1 ? 13 : tolerance);
        assert.equal(next, step.length, `Letter ${id} must accept its own guide`);
      }
    }
    assert.deepEqual(guide.targets, guide.steps.flat());
  }
  const dot = drawing.getGuide(5).steps.at(-1);
  assert.equal(drawing.advanceDrawingTarget(dot, 0, { x: 40, y: 40 }, 13), 0);
});
