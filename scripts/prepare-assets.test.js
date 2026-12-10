const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { prepareAssets } = require('./prepare-assets');

// Run locally with: node --test scripts/prepare-assets.test.js
function temporaryProject(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'huroofi-assets-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'services'), { recursive: true });
  fs.mkdirSync(path.join(root, 'assets', 'images'), { recursive: true });
  // Skip icon rendering: these regression tests concern audio preservation.
  fs.writeFileSync(path.join(root, 'assets', 'images', 'icon.png'), 'existing icon');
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
  prepareAssets(root);
  assert.deepEqual(snapshot(audio), before);
});

test('leaves an empty audio registry unchanged', t => {
  const root = temporaryProject(t);
  const audio = path.join(root, 'assets', 'audio');
  fs.mkdirSync(audio);
  fs.writeFileSync(path.join(audio, 'registry.ts'), '');
  prepareAssets(root);
  assert.deepEqual(snapshot(audio), [['registry.ts', '']]);
});

test('does not create a missing audio folder or placeholders', t => {
  const root = temporaryProject(t);
  prepareAssets(root);
  assert.equal(fs.existsSync(path.join(root, 'assets', 'audio')), false);
});

test('does not rename a GitHub file that conflicts with the audio folder', t => {
  const root = temporaryProject(t);
  const file = path.join(root, 'assets', 'audio');
  fs.writeFileSync(file, 'original user content');
  prepareAssets(root);
  assert.equal(fs.statSync(file).isFile(), true);
  assert.equal(fs.readFileSync(file, 'utf8'), 'original user content');
  assert.equal(fs.existsSync(`${file}.github-original`), false);
});

test('does not overwrite the external mapping or audio documentation', t => {
  const root = temporaryProject(t);
  fs.mkdirSync(path.join(root, 'constants'));
  fs.mkdirSync(path.join(root, 'docs'));
  fs.writeFileSync(path.join(root, 'constants', 'letterSounds.ts'), 'user mapping');
  fs.writeFileSync(path.join(root, 'docs', 'AUDIO_FILES.md'), 'user documentation');
  prepareAssets(root);
  assert.equal(fs.readFileSync(path.join(root, 'constants', 'letterSounds.ts'), 'utf8'), 'user mapping');
  assert.equal(fs.readFileSync(path.join(root, 'docs', 'AUDIO_FILES.md'), 'utf8'), 'user documentation');
});

test('external registry matches all 28 exact filenames in Arabic alphabet order', () => {
  const root = path.resolve(__dirname, '..');
  const source = fs.readFileSync(path.join(root, 'constants', 'letterSounds.ts'), 'utf8');
  const entries = [...source.matchAll(/id: (\d+), char: '([^']+)', name: '[^']+', file: '([^']+)', loadAudio: \(\) => require\('([^']+)'\)/g)];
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
  entries.forEach((entry, index) => {
    assert.equal(Number(entry[1]), index + 1);
    assert.equal(entry[4], `../assets/audio/${entry[3]}`);
    assert.equal(fs.existsSync(path.resolve(root, 'constants', entry[4])), true, `Missing ${entry[3]}`);
  });
});
