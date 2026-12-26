const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
function runtime(nativeModule) {
 const module = { exports: {} };
 const source = fs.readFileSync(path.resolve(__dirname, '../services/audioRuntime.ts'), 'utf8');
 const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
 vm.runInNewContext(compiled, { module, exports: module.exports, require: () => nativeModule() });
 return module.exports;
}
test('missing native audio or AudioFocus/mode errors resolve null, never an unhandled rejection', async () => {
 for (const native of [() => { throw new Error('Native module missing'); }, () => ({ Audio: { setAudioModeAsync: async () => { throw new Error('AudioFocus denied'); } } })]) {
  const api = runtime(native);
  assert.equal(await api.getAudioPlaybackRuntime(), null);
  assert.equal(await api.getAudioPlaybackRuntime(), null);
 }
});
test('concurrent playback requests share initialization with recording/background playback disabled', async () => {
 let calls = 0;
 const Audio = { setAudioModeAsync: async options => {
  calls++;
  assert.equal(options.allowsRecordingIOS, false);
  assert.equal(options.staysActiveInBackground, false);
  assert.equal(options.playThroughEarpieceAndroid, false);
 } };
 const api = runtime(() => ({ Audio }));
 const results = await Promise.all([api.getAudioPlaybackRuntime(), api.getAudioPlaybackRuntime()]);
 assert.equal(calls, 1); assert.equal(results[0], Audio); assert.equal(results[1], Audio);
});
