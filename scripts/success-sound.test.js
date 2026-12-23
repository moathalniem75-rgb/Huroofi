const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { prepareSuccessSoundAsset } = require('./prepare-success-sound');

// Run with: node --test scripts/success-sound.test.js
// Tests only write audio inside disposable fixtures, never project assets.
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'huroofi-success-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

function upload(root, filename, contents = 'recording fixture') {
  const directory = path.join(root, 'assets', 'audio');
  fs.mkdirSync(directory, { recursive: true });
  const file = path.join(directory, filename);
  fs.writeFileSync(file, contents);
  return file;
}

function manifest(root) {
  return fs.readFileSync(path.join(root, 'constants', 'drawingSuccessSoundAsset.ts'), 'utf8');
}

function bundledPaths(root) {
  return Array.from(manifest(root).matchAll(/require\("([^"\n]+)"\)/g), match => match[1]);
}

test('missing upload generates no unresolved dependency or placeholder audio', t => {
  const root = fixture(t);
  prepareSuccessSoundAsset(root);
  assert.deepEqual(bundledPaths(root), []);
  assert.match(manifest(root), /drawingSuccessSoundAsset: number \| null = null;/);
  assert.equal(fs.existsSync(path.join(root, 'assets')), false);
  assert.equal(/https?:\/\//.test(manifest(root)), false);
});

test('uses the exact present filename for supported recording extensions', t => {
  for (const filename of ['drawing_success..mp4', 'drawing_success.mp3', 'drawing_success.m4a']) {
    const root = fixture(t);
    const file = upload(root, filename);
    const before = fs.readFileSync(file);
    prepareSuccessSoundAsset(root);
    assert.deepEqual(bundledPaths(root), [`../assets/audio/${filename}`]);
    assert.deepEqual(fs.readFileSync(file), before);
    const first = manifest(root);
    prepareSuccessSoundAsset(root);
    assert.equal(manifest(root), first);
  }
});

test('empty files and unrelated recordings remain untouched and are not bundled', t => {
  const root = fixture(t);
  const empty = upload(root, 'drawing_success..mp4', '');
  const unrelated = upload(root, 'ba_aa..mp4', 'existing Madd audio');
  const registry = upload(root, 'registry.ts', 'existing registry');
  prepareSuccessSoundAsset(root);
  assert.deepEqual(bundledPaths(root), []);
  assert.equal(fs.readFileSync(empty, 'utf8'), '');
  assert.equal(fs.readFileSync(unrelated, 'utf8'), 'existing Madd audio');
  assert.equal(fs.readFileSync(registry, 'utf8'), 'existing registry');
});

test('removed uploads clear stale imports and reuploads are discovered', t => {
  const root = fixture(t);
  const file = upload(root, 'drawing_success..mp4');
  prepareSuccessSoundAsset(root);
  assert.equal(bundledPaths(root).length, 1);
  fs.unlinkSync(file);
  prepareSuccessSoundAsset(root);
  assert.deepEqual(bundledPaths(root), []);
  upload(root, 'drawing_success.m4a');
  prepareSuccessSoundAsset(root);
  assert.deepEqual(bundledPaths(root), ['../assets/audio/drawing_success.m4a']);
});

test('success playback consumes only the verified manifest prepared by Expo config', () => {
  const root = path.resolve(__dirname, '..');
  const service = fs.readFileSync(path.join(root, 'services', 'drawingSuccessAudio.ts'), 'utf8');
  const config = fs.readFileSync(path.join(root, 'app.config.js'), 'utf8');
  assert.match(service, /import \{ drawingSuccessSoundAsset \} from '@\/constants\/drawingSuccessSoundAsset'/);
  assert.equal(service.includes("require('../assets/audio/"), false);
  assert.match(config, /require\('\.\/scripts\/prepare-success-sound'\)/);
  assert.ok(config.indexOf('prepareSuccessSoundAsset(__dirname);') < config.indexOf('module.exports'));
});
