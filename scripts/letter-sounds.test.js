const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const recordingPaths = require('../constants/letterSoundPaths.json');
const expectedFiles = [
 'alif.mp4', 'baa.mp4', 'taa.mp4', 'thaa.mp4', 'jeem.mp4', 'haa.mp4', 'khaa.mp4',
 'dal.mp4', 'thal.mp4', 'raa.mp4', 'zay.mp4', 'seen.mp4', 'sheen.mp4', 'sad.mp4',
 'dad.mp4', 'taa2.mp4', 'zaa.mp4', 'ayn.mp4', 'ghayn.mp4', 'faa.mp4', 'qaf.mp4',
 'kaf.mp4', 'lam.mp4', 'meem.mp4', 'noon.mp4', 'haa2.mp4', 'waw.mp4', 'yaa.mp4',
];

function loadTs(relative, resolveImport, logs = []) {
 const source = fs.readFileSync(path.join(root, relative), 'utf8');
 const js = ts.transpileModule(source, { compilerOptions: {
  module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020,
 } }).outputText;
 const module = { exports: {} };
 vm.runInNewContext(js, {
  module, exports: module.exports, require: resolveImport,
  console: { warn: (...args) => logs.push(args), error: (...args) => logs.push(args) },
 }, { filename: relative });
 return module.exports;
}

// Asset IDs and expo-av are contract stubs. These tests do not simulate a real
// speaker or certify device playback, and never modify assets/audio.
function harness(emptyManifest = false) {
 const assetLoads = [], events = [], logs = [];
 const manifest = loadTs('constants/letterSoundAssets.ts', name => {
  const index = expectedFiles.findIndex(file => name === `../${recordingPaths[file]}`);
  assert.ok(index >= 0, `Unexpected bundled recording ${name}`);
  assetLoads.push(name);
  return 1000 + index;
 });
 const mapping = loadTs('constants/letterSounds.ts', name => {
  if (name === './letterSoundPaths.json') return recordingPaths;
  assert.equal(name, './letterSoundAssets');
  return emptyManifest ? { letterSoundAssets: {} } : manifest;
 });
 const Audio = { Sound: { createAsync: async (source, options) => {
  assert.equal(typeof source, 'number', 'Letter sounds must pass a local require() module to expo-av');
  assert.equal(options.shouldPlay, false);
  events.push(['load', source]);
  return { sound: {
   stopAsync: async () => { events.push(['stop', source]); },
   unloadAsync: async () => { events.push(['unload', source]); },
   setOnPlaybackStatusUpdate: () => {},
   playAsync: async () => { events.push(['play', source]); return { isLoaded: true }; },
  } };
 } } };
 const service = loadTs('services/audio.ts', name => {
  if (name === 'expo-av') return { Audio };
  if (name === '@/constants/letterSounds') return mapping;
  throw new Error(`Audio must not depend on the font reader, filesystem or Buffer: ${name}`);
 }, logs);
 return { service, mapping, manifest, assetLoads, events, logs };
}

test('all 28 literal require paths match the exact recording names and are deferred', () => {
 const { manifest, mapping, assetLoads } = harness();
 assert.equal(assetLoads.length, 0);
 assert.deepEqual(Object.keys(manifest.letterSoundAssets), expectedFiles);
 assert.deepEqual(Array.from(mapping.letterSounds, letter => letter.file), expectedFiles);
 for (const [index, letter] of mapping.letterSounds.entries()) {
  assert.equal(letter.id, index + 1);
  assert.equal(letter.loadAudio(), 1000 + index);
 }
 assert.deepEqual(assetLoads, expectedFiles.map(file => `../${recordingPaths[file]}`));
});

test('every supplied root recording exists with its exact case-sensitive filename', () => {
 const names = new Set(fs.readdirSync(path.join(root, 'assets')));
 for (const filename of expectedFiles) {
  const relative = recordingPaths[filename];
  assert.ok(relative, `Missing path catalog entry: ${filename}`);
  assert.ok(names.has(path.basename(relative)), `Missing exact filename: ${relative}`);
  const info = fs.statSync(path.join(root, relative));
  assert.ok(info.isFile() && info.size > 0, `Empty recording: ${relative}`);
 }
});

test('uploaded spelling aliases keep the correct letter and do not mix similar recordings', () => {
 const { mapping } = harness();
 const expected = { 3: 'assets/taa.mp4', 4: 'assets/thaa.mp4', 6: 'assets/haa.mp4',
  14: 'assets/saad.mp4', 15: 'assets/daad.mp4', 16: 'assets/tha.mp4',
  17: 'assets/zah.mp4', 18: 'assets/ain.mp4', 19: 'assets/ghain.mp4', 26: 'assets/heh.mp4' };
 for (const [id, relative] of Object.entries(expected)) {
  const letter = mapping.letterSounds.find(item => item.id === Number(id));
  assert.equal(mapping.getLetterSoundPath(letter.file), relative);
 }
 assert.equal(new Set(Object.values(recordingPaths)).size, 28);
});

test('Letter Sounds uses expo-av and local modules for all 28 letters, without importing font code', async () => {
 const { service, events } = harness();
 for (let id = 1; id <= 28; id++) assert.equal(await service.playLetterSound(id), true);
 assert.equal(events.filter(([event]) => event === 'load').length, 28);
 assert.equal(events.filter(([event]) => event === 'play').length, 28);
 await service.stopAudio();
});

test('the old empty manifest reproduces the reported playback failure before expo-av loads', async () => {
 const { service, events, logs } = harness(true);
 assert.equal(await service.playLetterSound(1), false);
 assert.deepEqual(events, []);
 assert.ok(logs.some(args => args.some(value => String(value).includes('Missing bundled recording loader for assets/alif.mp4'))));
});

test('playing another letter stops and unloads the previous sound before loading the new one', async () => {
 const { service, events } = harness();
 assert.equal(await service.playLetterSound(1), true);
 assert.equal(await service.playLetterSound(2), true);
 assert.deepEqual(events, [
  ['load', 1000], ['play', 1000], ['stop', 1000], ['unload', 1000], ['load', 1001], ['play', 1001],
 ]);
 await service.stopAudio();
});

test('rapid taps play only the latest requested letter', async () => {
 const { service, events } = harness();
 const results = await Promise.all([service.playLetterSound(1), service.playLetterSound(2), service.playLetterSound(3)]);
 assert.deepEqual(results, [false, false, true]);
 assert.deepEqual(events, [['load', 1002], ['play', 1002]]);
 await service.stopAudio();
});

test('the existing parent mute is respected and unmuting restores playback', async () => {
 const { service, events } = harness();
 service.setAudioMuted(true);
 assert.equal(await service.playLetterSound(1), false);
 assert.deepEqual(events, []);
 service.setAudioMuted(false);
 assert.equal(await service.playLetterSound(1), true);
 await service.stopAudio();
});
