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

test('missing or empty uploads never leave unresolved Metro requires or shift sound indices', t => {
  const root = project(t);
  upload(root, 'madd_waw.m4a.mp4');
  // Older recordings remain on disk but must never be used by these three cards.
  ['madd_alef..mp4', 'madd_waw..mp4', 'madd_yaa..mp4'].forEach(filename => upload(root, filename));
  fs.writeFileSync(path.join(root, 'assets', 'audio', 'madd_alef.m4a.mp4'), Buffer.alloc(0));
  const result = prepareMaddIntroSoundAssets(root);
  assert.deepEqual(result.missing, ['madd_alef.m4a.mp4', 'madd_yaa.m4a.mp4']);
  assert.match(manifest(root), /\[\n  undefined,\n  \(\) => require\('\.\.\/assets\/audio\/madd_waw\.m4a\.mp4'\),\n  undefined,\n\];/);
  fs.unlinkSync(path.join(root, 'assets', 'audio', 'madd_waw.m4a.mp4'));
  prepareMaddIntroSoundAssets(root);
  assert.equal(manifest(root).includes('require('), false);
});

function playback(options = {}) {
  const events = [];
  const errors = [];
  let cacheCalls = 0;
  class Sound {
    setOnPlaybackStatusUpdate(callback) { this.onStatus = callback; }
    async loadAsync(source) {
      this.source = source;
      events.push(['load', source]);
      if (options.loadError) throw new Error(options.loadError);
      return options.loadStatus || { isLoaded: true };
    }
    async playAsync() {
      if (options.playError) throw new Error(options.playError);
      events.push(['play', this.source]);
      if (options.statusError) this.onStatus?.({ isLoaded: false, error: options.statusError });
      return { isLoaded: true };
    }
    async stopAsync() { events.push(['stop', this.source]); }
    async unloadAsync() { events.push(['unload', this.source]); }
  }
  const modules = {
    './audioRuntime': { getAudioPlaybackRuntime: async () => options.runtimeUnavailable ? null : ({ Sound }) },
    './audioCache': { cachedOrBundledAudio: async (file, load) => { cacheCalls++; return load ? load() : null; } },
    '@/constants/audioCacheCatalog': { maddAudioFilename: (id, ending) => id === 2 ? ['ba_aa..mp4', 'ba_oo..mp4', 'ba_ee..mp4'][ending] : null },
    '@/constants/maddSoundAssets': { maddSoundAssets: { 2: [() => 20, () => 21, () => 22] } },
    '@/constants/maddIntroSoundAssets': { maddIntroSoundAssets: [() => 101, () => 102, () => 103] },
  };
  const module = { exports: {} };
  const source = fs.readFileSync(path.resolve(__dirname, '../services/maddAudio.ts'), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  vm.runInNewContext(compiled, { module, exports: module.exports, console: { error: message => errors.push(message) }, require: name => {
    assert.ok(modules[name], `Unexpected dependency: ${name}`);
    return modules[name];
  } });
  return { api: module.exports, events, errors, cacheCalls: () => cacheCalls };
}

test('intro preparation uses the same nonempty local-file rule as the other Madd cards', t => {
  const root = project(t);
  maddIntroFilenames.forEach(filename => {
    // A decoder, not a special header gate, determines whether media is playable.
    fs.writeFileSync(path.join(root, 'assets', 'audio', filename), Buffer.from('nonempty media fixture'));
  });
  assert.deepEqual(prepareMaddIntroSoundAssets(root).bundled, maddIntroFilenames);
  assert.equal(Array.from(manifest(root).matchAll(/require\(/g)).length, 3);
});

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

test('both sets call the same Madd play function and require the exact three local assets', async () => {
  const state = playback();
  for (const set of [1, 2]) {
    for (const ending of [0, 1, 2]) await state.api.playMaddSound(1, ending, false, true);
  }
  assert.deepEqual(state.events.filter(event => event[0] === 'play'), [
    ['play', 101], ['play', 102], ['play', 103],
    ['play', 101], ['play', 102], ['play', 103],
  ]);
  assert.equal(state.cacheCalls(), 0);
  const component = fs.readFileSync(path.resolve(__dirname, '../components/feature/Madd.tsx'), 'utf8');
  assert.ok(component.includes('playSyllable(1,index,true)'));
  assert.ok(component.includes('playSyllable(item.id,ending,item.id===1)'));
  // The three-card tab and Alef list use the exact same bundled recordings.
  assert.ok(component.includes('playSyllable(1,ending,true);'));
  assert.equal(component.includes('playSyllable(1,ending);'), false);
  const assetMap = fs.readFileSync(path.resolve(__dirname, '../constants/maddIntroSoundAssets.ts'), 'utf8');
  assert.deepEqual(Array.from(assetMap.matchAll(/require\('\.\.\/assets\/audio\/([^']+)'\)/g), match => match[1]), maddIntroFilenames);
  await state.api.stopMaddSound();
});

test('repeated taps restart each requested bundled recording through the existing player', async () => {
  const state = playback();
  for (const set of ['three-letter tab', 'Alef list']) {
    for (const ending of [0, 1, 2]) {
      await state.api.playMaddSound(1, ending, false, true);
      await state.api.playMaddSound(1, ending, false, true);
    }
  }
  assert.deepEqual(state.events.filter(event => event[0] === 'play'), [
    ['play', 101], ['play', 101], ['play', 102], ['play', 102], ['play', 103], ['play', 103],
    ['play', 101], ['play', 101], ['play', 102], ['play', 102], ['play', 103], ['play', 103],
  ]);
  assert.equal(state.cacheCalls(), 0);
  await state.api.stopMaddSound();
});

test('fast taps on either requested set preserve latest-tap playback for every ending', async () => {
  for (const set of ['three-letter tab', 'Alef list']) {
    for (const ending of [0, 1, 2]) {
      const state = playback();
      await Promise.all([
        state.api.playMaddSound(1, (ending + 1) % 3, false, true),
        state.api.playMaddSound(1, ending, false, true),
        state.api.playMaddSound(1, ending, false, true),
      ]);
      assert.deepEqual(state.events.filter(event => event[0] === 'play'), [['play', 101 + ending]]);
      assert.equal(state.cacheCalls(), 0);
      await state.api.stopMaddSound();
    }
  }
});

test('requested cards report exact load, play and asynchronous decoder errors with filenames', async () => {
  const nativeMessage = 'Native decoder: unsupported audio track';
  for (const options of [
    { loadError: nativeMessage },
    { playError: nativeMessage },
    { loadStatus: { isLoaded: false, error: nativeMessage } },
    { statusError: nativeMessage },
  ]) {
    const state = playback(options);
    const reports = [];
    await state.api.playMaddSound(1, 0, false, true, (filename, message) => reports.push([filename, message]));
    assert.deepEqual(reports, [['madd_alef.m4a.mp4', nativeMessage]]);
    assert.equal(state.errors.length, 1);
    assert.ok(state.errors[0].includes(nativeMessage));
    await state.api.stopMaddSound();
  }
});

test('initialization failure is reported honestly without inventing a native exception', async () => {
  const state = playback({ runtimeUnavailable: true });
  const reports = [];
  await state.api.playMaddSound(1, 2, false, true, (filename, message) => reports.push([filename, message]));
  assert.equal(reports[0][0], 'madd_yaa.m4a.mp4');
  assert.ok(reports[0][1].includes('No native error message was returned.'));
  assert.equal(state.events.length, 0);
});

test('errors in unrelated cards retain their original silent behavior', async () => {
  const state = playback({ loadError: 'Unrelated decoder error' });
  const reports = [];
  await state.api.playMaddSound(2, 0, false, false, (filename, message) => reports.push([filename, message]));
  assert.equal(reports.length, 0);
  assert.equal(state.errors.length, 0);
  assert.equal(state.cacheCalls(), 1);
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
