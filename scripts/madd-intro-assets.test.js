const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { prepareMaddIntroSoundAssets, maddIntroFilenames } = require('./prepare-madd-assets');

// Run: node --test scripts/madd-intro-assets.test.js
// Fixtures never download or modify the application's audio recordings.
function project(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'huroofi-madd-intro-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'assets', 'audio'), { recursive: true });
  return root;
}
function upload(root, filename) {
  const bytes = Buffer.alloc(32);
  bytes.writeUInt32BE(32, 0);
  bytes.write('ftyp', 4, 'ascii');
  fs.writeFileSync(path.join(root, 'assets', 'audio', filename), bytes);
}
function manifest(root) {
  return fs.readFileSync(path.join(root, 'constants', 'maddIntroSoundAssets.ts'), 'utf8');
}

test('introduction filenames and Arabic text are exact and ordered', t => {
  assert.deepEqual(maddIntroFilenames, ['madd_alef.m4a.mp4', 'madd_waw.m4a.mp4', 'madd_yaa.m4a.mp4']);
  const root = project(t);
  maddIntroFilenames.forEach(filename => upload(root, filename));
  const before = maddIntroFilenames.map(filename => fs.readFileSync(path.join(root, 'assets', 'audio', filename)));
  const result = prepareMaddIntroSoundAssets(root);
  assert.deepEqual(result.bundled, maddIntroFilenames);
  assert.deepEqual(result.missing, []);
  const source = manifest(root);
  assert.ok(source.includes("['آ', 'أو', 'إي']"));
  assert.deepEqual(Array.from(source.matchAll(/require\('\.\.\/assets\/audio\/([^']+)'\)/g), match => match[1]), maddIntroFilenames);
  assert.equal(/https?:\/\//.test(source), false);
  prepareMaddIntroSoundAssets(root);
  assert.equal(manifest(root), source);
  maddIntroFilenames.forEach((filename, index) => assert.deepEqual(fs.readFileSync(path.join(root, 'assets', 'audio', filename)), before[index]));
});

test('missing or invalid uploads never leave unresolved Metro requires or shift sound indices', t => {
  const root = project(t);
  upload(root, 'madd_waw.m4a.mp4');
  // Older recordings remain on disk but must never be used by these three cards.
  ['madd_alef..mp4', 'madd_waw..mp4', 'madd_yaa..mp4'].forEach(filename => upload(root, filename));
  fs.writeFileSync(path.join(root, 'assets', 'audio', 'madd_alef.m4a.mp4'), '<html>not an audio recording</html>');
  const result = prepareMaddIntroSoundAssets(root);
  assert.deepEqual(result.missing, ['madd_alef.m4a.mp4', 'madd_yaa.m4a.mp4']);
  assert.match(manifest(root), /\[\n  undefined,\n  \(\) => require\('\.\.\/assets\/audio\/madd_waw\.m4a\.mp4'\),\n  undefined,\n\];/);
  fs.unlinkSync(path.join(root, 'assets', 'audio', 'madd_waw.m4a.mp4'));
  prepareMaddIntroSoundAssets(root);
  assert.equal(manifest(root).includes('require('), false);
});

function playback() {
  const events = [];
  let cacheCalls = 0;
  class Sound {
    setOnPlaybackStatusUpdate() {}
    async loadAsync(source) { this.source = source; events.push(['load', source]); return { isLoaded: true }; }
    async playAsync() { events.push(['play', this.source]); return { isLoaded: true }; }
    async stopAsync() { events.push(['stop', this.source]); }
    async unloadAsync() { events.push(['unload', this.source]); }
  }
  const modules = {
    './audioRuntime': { getAudioPlaybackRuntime: async () => ({ Sound }) },
    './audioCache': { cachedOrBundledAudio: async (file, load) => { cacheCalls++; return load ? load() : null; } },
    '@/constants/audioCacheCatalog': { maddAudioFilename: (id, ending) => id === 2 ? ['ba_aa..mp4', 'ba_oo..mp4', 'ba_ee..mp4'][ending] : null },
    '@/constants/maddSoundAssets': { maddSoundAssets: { 2: [() => 20, () => 21, () => 22] } },
    '@/constants/maddIntroSoundAssets': { maddIntroSoundAssets: [() => 101, () => 102, () => 103] },
  };
  const module = { exports: {} };
  const source = fs.readFileSync(path.resolve(__dirname, '../services/maddAudio.ts'), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  vm.runInNewContext(compiled, { module, exports: module.exports, require: name => {
    assert.ok(modules[name], `Unexpected dependency: ${name}`);
    return modules[name];
  } });
  return { api: module.exports, events, cacheCalls: () => cacheCalls };
}

test('each introduction plays only its own bundled asset, with no cache or network lookup', async () => {
  const state = playback();
  for (const ending of [0, 1, 2]) await state.api.playMaddIntroSound(ending, false);
  assert.deepEqual(state.events.filter(event => event[0] === 'play'), [['play', 101], ['play', 102], ['play', 103]]);
  assert.equal(state.cacheCalls(), 0);
  await state.api.playMaddSound(2, 1, false);
  assert.equal(state.cacheCalls(), 1);
  assert.deepEqual(state.events.at(-1), ['play', 21]);
  await state.api.stopMaddSound();
});

test('rapid taps keep only the latest introduction; mute and missing slots remain silent', async () => {
  const state = playback();
  await Promise.all([state.api.playMaddIntroSound(0, false), state.api.playMaddIntroSound(2, false)]);
  assert.deepEqual(state.events.filter(event => event[0] === 'play'), [['play', 103]]);
  await state.api.playMaddIntroSound(1, true);
  await state.api.playMaddIntroSound(99, false);
  assert.equal(state.events.filter(event => event[0] === 'play').length, 1);
  assert.equal(state.cacheCalls(), 0);
});
