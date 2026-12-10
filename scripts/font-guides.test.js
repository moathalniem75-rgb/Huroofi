const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { deriveFontGuides, readTrueType } = require('./font-guide-geometry');
const { findCairoBold, loadRecognizer, verifyFontGuides, generateFontGuides } = require('./generate-font-guides');
const root = path.resolve(__dirname, '..');
const buffer = fs.readFileSync(findCairoBold());
const guides = deriveFontGuides(buffer);
const recognizer = loadRecognizer(root);

// Uses the real bundled Cairo TTF, not fixture coordinates or a different font.
test('portable Uint8Array font bytes produce the same guides as Node Buffer', () => {
 const bytes = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
 assert.deepEqual(deriveFontGuides(bytes), guides);
 // Respect an offset into a larger byte array, as native readers may return one.
 const padded = new Uint8Array(buffer.byteLength + 16);
 padded.set(bytes, 8);
 assert.deepEqual(deriveFontGuides(padded.subarray(8, 8 + bytes.byteLength)), guides);
});
test('actual bundled Cairo font contains each requested glyph', () => {
 const font = readTrueType(buffer);
 for (const char of ['ج', 'ح', 'خ', 'ه']) assert.ok(font.glyph(char).length > 0);
});
test('all four guides complete exact and child-jitter traces in both modes', () => {
 const checks = verifyFontGuides(guides, recognizer);
 assert.equal(checks.length, 4);
 assert.ok(checks.every(check => check.exactTrace && check.childJitterTrace && check.bothModes));
});
test('jeem, haa, and khaa share the exact generated body, with separate final dot steps', () => {
 assert.deepEqual(guides[5].strokes, guides[6].strokes);
 assert.deepEqual(guides[7].strokes, guides[6].strokes);
 assert.equal(guides[6].steps.length, 1);
 for (const id of [5,7]) {
  assert.equal(guides[id].steps.length, 2);
  assert.deepEqual(guides[id].steps[1], guides[id].dots);
 }
 assert.ok(guides[5].dots[0].y > guides[5].strokes[0][0].y);
 assert.ok(guides[7].dots[0].y < Math.min(...guides[7].strokes[0].map(point=>point.y)));
});
test('heh loop closes at the start; samples remain evenly distributed', () => {
 const loop = guides[26].strokes[0];
 assert.deepEqual(loop[0], loop.at(-1));
 assert.equal(guides[26].closedLoop, true);
 for (const guide of Object.values(guides)) {
  const stroke = guide.strokes[0];
  for (let index=1; index<stroke.length; index++) {
   const spacing = recognizer.pointDistance(stroke[index-1], stroke[index]);
   assert.ok(spacing > 4 && spacing < 16, `Unexpected spacing ${spacing}`);
  }
 }
});
test('random touches and reversed open strokes cannot complete a letter', () => {
 for (const id of [5,6,7,26]) {
  const state = recognizer.createTraceState(), guide=guides[id];
  recognizer.beginTrace(state);
  for (let index=0;index<30;index++) recognizer.moveTrace(state, guide.steps, {x:15,y:15}, recognizer.traceSettings(true,0));
  recognizer.endTrace(state, guide.steps);
  assert.equal(state.done, false);
 }
 for (const id of [5,6,7]) {
  const state=recognizer.createTraceState(),guide=guides[id];
  recognizer.beginTrace(state);
  [...guide.strokes[0]].reverse().forEach(p=>recognizer.moveTrace(state,guide.steps,p,recognizer.traceSettings(true,0)));
  recognizer.endTrace(state,guide.steps);
  assert.equal(state.done,false);
 }
});
test('font generation is deterministic and records successful real-font checks', () => {
 const result=generateFontGuides(root,{strict:true});
 assert.equal(result.font,'Cairo_700Bold');
 assert.equal(result.checks.length,4);
 assert.deepEqual(result.guides,guides);
 assert.equal(result.sourceHash.length,64);
});
