const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { prepareAssets, prepareLetterSoundAssets } = require('./prepare-assets');
const recordingPaths = require('../constants/letterSoundPaths.json');

// Run locally with: node --test scripts/prepare-assets.test.js
function temporaryProject(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'huroofi-assets-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'services'), { recursive: true });
  fs.mkdirSync(path.join(root, 'constants'), { recursive: true });
  fs.mkdirSync(path.join(root, 'assets', 'images'), { recursive: true });
  // Skip icon rendering: these regression tests concern audio preservation.
  fs.writeFileSync(path.join(root, 'assets', 'images', 'icon.png'), 'existing icon');
  fs.copyFileSync(path.resolve(__dirname, '../constants/letterSounds.ts'), path.join(root, 'constants', 'letterSounds.ts'));
  fs.writeFileSync(path.join(root, 'services', 'letters.ts'),
    "const rows = [\n ['أ','الألف','أَرْنَبٌ','فَأْرٌ','عَصَا','rabbit','mouse','magic-staff'],\n];\n");
  return root;
}

function snapshot(directory) {
  return fs.readdirSync(directory).sort().map(name => {
    const file = path.join(directory, name);
    return fs.statSync(file).isDirectory()
      ? [name, snapshot(file)]
      : [name, fs.readFileSync(file).toString('base64')];
  });
}

function getManifest(root) {
  return fs.readFileSync(path.join(root, 'constants', 'letterSoundAssets.ts'), 'utf8');
}

function getBundledFiles(root) {
  return [...getManifest(root).matchAll(/require\('\.\.\/assets\/audio\/([^']+)'\)/g)].map(match => match[1]);
}

function getBundledPaths(root) {
  return [...getManifest(root).matchAll(/require\('\.\.\/([^']+)'\)/g)].map(match => match[1]);
}

test('GitHub uploads in assets/ generate all 28 root requires even without assets/audio', t => {
  const root = temporaryProject(t);
  for (const relative of Object.values(recordingPaths)) {
    fs.writeFileSync(path.join(root, relative), Buffer.from([1, 2, 3]));
  }
  const before = snapshot(path.join(root, 'assets'));
  prepareLetterSoundAssets(root);
  prepareLetterSoundAssets(root);
  assert.deepEqual(getBundledPaths(root), Object.values(recordingPaths));
  assert.equal(getManifest(root).includes('../assets/audio/'), false);
  for (const relative of getBundledPaths(root)) assert.ok(fs.statSync(path.join(root, relative)).size > 0);
  assert.deepEqual(snapshot(path.join(root, 'assets')), before);
});

test('verified root uploads replace stale audio-folder imports and take precedence over legacy copies', t => {
  const root = temporaryProject(t);
  const audio = path.join(root, 'assets', 'audio');
  fs.mkdirSync(audio);
  for (const [logical, relative] of Object.entries(recordingPaths)) {
    fs.writeFileSync(path.join(root, relative), Buffer.from([1, 2, 3]));
    fs.writeFileSync(path.join(audio, logical), Buffer.from([4, 5, 6]));
  }
  fs.writeFileSync(path.join(root, 'constants', 'letterSoundAssets.ts'),
    "export const letterSoundAssets = { 'alif.mp4': () => require('../assets/audio/alif.mp4') };\n");
  const before = snapshot(path.join(root, 'assets'));
  prepareLetterSoundAssets(root);
  assert.deepEqual(getBundledPaths(root), Object.values(recordingPaths));
  assert.deepEqual(snapshot(path.join(root, 'assets')), before);
});

test('an incomplete root upload does not generate requires for nonexistent recordings', t => {
  const root = temporaryProject(t);
  fs.writeFileSync(path.join(root, 'assets', 'alif.mp4'), Buffer.from([1, 2, 3]));
  prepareLetterSoundAssets(root);
  assert.deepEqual(getBundledPaths(root), ['assets/alif.mp4']);
  assert.equal(getManifest(root).includes('../assets/audio/'), false);
});

test('does not add, remove, rename, or rewrite any audio content on repeated runs', t => {
  const root = temporaryProject(t);
  const audio = path.join(root, 'assets', 'audio');
  fs.mkdirSync(path.join(audio, 'nested'), { recursive: true });
  fs.writeFileSync(path.join(audio, 'alif.mp4'), Buffer.from([0, 255, 34, 128]));
  fs.writeFileSync(path.join(audio, 'haa.mp4'), 'Haa ح recording');
  fs.writeFileSync(path.join(audio, 'haa2.mp4'), 'Haa ه recording');
  fs.writeFileSync(path.join(audio, 'registry.ts'), 'export const userRegistry = true;');
  fs.writeFileSync(path.join(audio, 'nested', 'original.mp3'), 'user recording');
  const before = snapshot(audio);
  prepareAssets(root);
  const manifest = getManifest(root);
  prepareAssets(root);
  assert.deepEqual(snapshot(audio), before);
  assert.equal(getManifest(root), manifest);
  assert.deepEqual(getBundledFiles(root), ['alif.mp4', 'haa.mp4', 'haa2.mp4']);
});

test('leaves an empty audio registry unchanged', t => {
  const root = temporaryProject(t);
  const audio = path.join(root, 'assets', 'audio');
  fs.mkdirSync(audio);
  fs.writeFileSync(path.join(audio, 'registry.ts'), '');
  prepareAssets(root);
  assert.deepEqual(snapshot(audio), [['registry.ts', '']]);
  assert.deepEqual(getBundledFiles(root), []);
});

test('does not create a missing audio folder or unresolved asset imports', t => {
  const root = temporaryProject(t);
  prepareAssets(root);
  assert.equal(fs.existsSync(path.join(root, 'assets', 'audio')), false);
  assert.deepEqual(getBundledFiles(root), []);
});

test('does not rename a GitHub file that conflicts with the audio folder', t => {
  const root = temporaryProject(t);
  const file = path.join(root, 'assets', 'audio');
  fs.writeFileSync(file, 'original user content');
  prepareAssets(root);
  assert.equal(fs.statSync(file).isFile(), true);
  assert.equal(fs.readFileSync(file, 'utf8'), 'original user content');
  assert.equal(fs.existsSync(`${file}.github-original`), false);
  assert.deepEqual(getBundledFiles(root), []);
});

test('does not overwrite the exact mapping or audio documentation', t => {
  const root = temporaryProject(t);
  const mappingFile = path.join(root, 'constants', 'letterSounds.ts');
  const mapping = fs.readFileSync(mappingFile, 'utf8');
  fs.mkdirSync(path.join(root, 'docs'));
  fs.writeFileSync(path.join(root, 'docs', 'AUDIO_FILES.md'), 'user documentation');
  prepareAssets(root);
  assert.equal(fs.readFileSync(mappingFile, 'utf8'), mapping);
  assert.equal(fs.readFileSync(path.join(root, 'docs', 'AUDIO_FILES.md'), 'utf8'), 'user documentation');
});

test('omits initially empty recordings but preserves a populated manifest when no files are visible', t => {
  const root = temporaryProject(t);
  const audio = path.join(root, 'assets', 'audio');
  fs.mkdirSync(audio);
  fs.writeFileSync(path.join(audio, 'alif.mp4'), '');
  prepareLetterSoundAssets(root);
  assert.deepEqual(getBundledFiles(root), []);
  fs.writeFileSync(path.join(audio, 'alif.mp4'), Buffer.from([0, 1, 2, 255]));
  prepareLetterSoundAssets(root);
  assert.deepEqual(getBundledFiles(root), ['alif.mp4']);
  const populatedManifest = getManifest(root);
  // Remove only this disposable test fixture, never the actual user recordings.
  fs.unlinkSync(path.join(audio, 'alif.mp4'));
  prepareLetterSoundAssets(root);
  assert.equal(getManifest(root), populatedManifest);
  assert.deepEqual(getBundledFiles(root), ['alif.mp4']);
  fs.writeFileSync(path.join(audio, 'alif.mp4'), Buffer.from([0, 1, 2, 255]));
  prepareLetterSoundAssets(root);
  assert.equal(getManifest(root), populatedManifest);
});

test('a temporary unavailable audio folder cannot erase all 28 local requires', t => {
  const root = temporaryProject(t);
  const audio = path.join(root, 'assets', 'audio');
  fs.mkdirSync(audio);
  const mapping = fs.readFileSync(path.join(root, 'constants', 'letterSounds.ts'), 'utf8');
  const filenames = [...mapping.matchAll(/file:\s*'([a-z0-9]+\.mp4)'/g)].map(match => match[1]);
  assert.equal(filenames.length, 28);
  for (const filename of filenames) fs.writeFileSync(path.join(audio, filename), Buffer.from([1, 2, 3]));
  prepareLetterSoundAssets(root);
  const populatedManifest = getManifest(root);
  const before = snapshot(audio);
  // Move only disposable fixtures to simulate a bootstrap without asset access.
  const unavailable = path.join(root, 'assets', 'unavailable-test-audio');
  fs.renameSync(audio, unavailable);
  prepareLetterSoundAssets(root);
  prepareLetterSoundAssets(root);
  assert.equal(getManifest(root), populatedManifest);
  assert.deepEqual(getBundledFiles(root), filenames);
  assert.deepEqual(snapshot(unavailable), before);
  assert.equal(fs.existsSync(audio), false);
});

test('external mapping keeps all 28 exact filenames in Arabic alphabet order', () => {
  const root = path.resolve(__dirname, '..');
  const source = fs.readFileSync(path.join(root, 'constants', 'letterSounds.ts'), 'utf8');
  const entries = [...source.matchAll(/id: (\d+), char: '([^']+)', name: '[^']+', file: '([^']+)', loadAudio: \(\) => loadRecording\('([^']+)'\)/g)];
  const expected = [
    ['ا', 'alif.mp4'], ['ب', 'baa.mp4'], ['ت', 'taa.mp4'], ['ث', 'thaa.mp4'],
    ['ج', 'jeem.mp4'], ['ح', 'haa.mp4'], ['خ', 'khaa.mp4'], ['د', 'dal.mp4'],
    ['ذ', 'thal.mp4'], ['ر', 'raa.mp4'], ['ز', 'zay.mp4'], ['س', 'seen.mp4'],
    ['ش', 'sheen.mp4'], ['ص', 'sad.mp4'], ['ض', 'dad.mp4'], ['ط', 'taa2.mp4'],
    ['ظ', 'zaa.mp4'], ['ع', 'ayn.mp4'], ['غ', 'ghayn.mp4'], ['ف', 'faa.mp4'],
    ['ق', 'qaf.mp4'], ['ك', 'kaf.mp4'], ['ل', 'lam.mp4'], ['م', 'meem.mp4'],
    ['ن', 'noon.mp4'], ['ه', 'haa2.mp4'], ['و', 'waw.mp4'], ['ي', 'yaa.mp4'],
  ];
  assert.deepEqual(entries.map(entry => [entry[2], entry[3]]), expected);
  assert.equal(source.includes("require('../assets/audio/"), false);
  entries.forEach((entry, index) => {
    assert.equal(Number(entry[1]), index + 1);
    assert.equal(entry[4], entry[3]);
  });
});
