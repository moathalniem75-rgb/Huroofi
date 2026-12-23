const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { prepareMaddSoundAssets, maddFilenames } = require('./prepare-madd-assets');

// Run locally with: node --test scripts/madd-assets.test.js
// All asset writes/removals in these tests use disposable fixtures only.
function temporaryProject(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'huroofi-madd-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'constants'));
  return root;
}

function upload(root, filename, bytes = Buffer.from([1, 2, 3])) {
  const directory = path.join(root, 'assets', 'audio');
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, filename), bytes);
}

function manifest(root) {
  return fs.readFileSync(path.join(root, 'constants', 'maddSoundAssets.ts'), 'utf8');
}

function bundledPaths(root) {
  return Array.from(manifest(root).matchAll(/require\('\.\.\/([^']+)'\)/g), match => match[1]);
}

function loaders(root) {
  const source = manifest(root)
    .replace(/^export type MaddSoundLoader = .*;\n/m, '')
    .replace(/^export const maddSoundAssets: .* = \{/m, 'const maddSoundAssets = {');
  return vm.runInNewContext(`${source}\nmaddSoundAssets;`, {
    require(relative) {
      const file = path.resolve(root, 'constants', relative);
      assert.ok(fs.statSync(file).isFile());
      assert.ok(fs.statSync(file).size > 0);
      return relative;
    },
  });
}

function snapshot(directory) {
  return fs.readdirSync(directory).sort().map(name => {
    const file = path.join(directory, name);
    return fs.statSync(file).isDirectory()
      ? [name, snapshot(file)]
      : [name, fs.readFileSync(file).toString('base64')];
  });
}

test('covers exactly 27 letters and 81 aa/oo/ee filenames with upload exceptions', () => {
  const prefixes = ['ba', 'ta', 'tha', 'jim', 'hha', 'kha', 'dal', 'dhal', 'ra', 'zay', 'sin', 'shin', 'sad', 'dad', 'taa', 'zaa', 'ayn', 'ghayn', 'fa', 'qaf', 'kaf', 'lam', 'mim', 'nun', 'ha', 'waw', 'ya'];
  assert.deepEqual(Object.keys(maddFilenames).map(Number), Array.from({ length: 27 }, (_, index) => index + 2));
  prefixes.forEach((prefix, index) => {
    const expected = ['aa', 'oo', 'ee'].map(ending => `${prefix}_${ending}..mp4`);
    if (index + 2 === 6) { expected[1] = 'haa_oo..mp4'; expected[2] = 'haa_ee..mp4'; }
    if (index + 2 === 17) expected[0] = 'zaa_aa.mp4';
    if (index + 2 === 26) expected[2] = 'ha._ee.mp4';
    assert.deepEqual(maddFilenames[index + 2], expected);
  });
  assert.equal(new Set(Object.values(maddFilenames).flat()).size, 81);
});

test('bundles all present recordings without modifying any existing audio or catalogs', t => {
  const root = temporaryProject(t);
  const filenames = Object.values(maddFilenames).flat();
  filenames.forEach(filename => upload(root, filename));
  upload(root, 'alif.mp4', 'original alif');
  upload(root, 'ayn.mp4', 'original ayn');
  upload(root, 'drawing_success..mp4', 'unrelated celebration recording');
  upload(root, 'registry.ts', 'export const registry = true;');
  fs.writeFileSync(path.join(root, 'constants', 'letterSoundAssets.ts'), 'existing activity catalog');
  fs.writeFileSync(path.join(root, 'constants', 'originalLetterSoundAssets.ts'), 'existing original catalog');
  const before = snapshot(path.join(root, 'assets'));
  prepareMaddSoundAssets(root);
  const first = manifest(root);
  prepareMaddSoundAssets(root);
  assert.equal(manifest(root), first);
  assert.deepEqual(bundledPaths(root), filenames.map(filename => `assets/audio/${filename}`));
  assert.deepEqual(snapshot(path.join(root, 'assets')), before);
  assert.equal(fs.readFileSync(path.join(root, 'constants', 'letterSoundAssets.ts'), 'utf8'), 'existing activity catalog');
  assert.equal(fs.readFileSync(path.join(root, 'constants', 'originalLetterSoundAssets.ts'), 'utf8'), 'existing original catalog');
  const catalog = loaders(root);
  assert.equal(catalog[1], undefined);
  for (const [id, names] of Object.entries(maddFilenames)) {
    names.forEach((name, index) => assert.equal(catalog[id][index](), `../assets/audio/${name}`));
  }
});

test('missing audio directory generates no unresolved dependencies or network fallbacks', t => {
  const root = temporaryProject(t);
  prepareMaddSoundAssets(root);
  assert.deepEqual(bundledPaths(root), []);
  assert.equal(fs.existsSync(path.join(root, 'assets')), false);
  assert.equal(Object.keys(loaders(root)).length, 0);
  assert.equal(/https?:\/\//.test(manifest(root)), false);
});

test('partial uploads retain aa/oo/ee indices and ignore empty files', t => {
  const root = temporaryProject(t);
  upload(root, 'ba_ee..mp4');
  upload(root, 'ba_aa..mp4', Buffer.alloc(0));
  upload(root, 'zaa_aa.mp4');
  upload(root, 'ha._ee.mp4');
  prepareMaddSoundAssets(root);
  const catalog = loaders(root);
  assert.equal(catalog[2][0], undefined);
  assert.equal(catalog[2][1], undefined);
  assert.equal(catalog[2][2](), '../assets/audio/ba_ee..mp4');
  assert.equal(catalog[17][0](), '../assets/audio/zaa_aa.mp4');
  assert.equal(catalog[26][2](), '../assets/audio/ha._ee.mp4');
  assert.equal(catalog[3], undefined);
  assert.equal(bundledPaths(root).length, 3);
});

test('removed recordings never leave stale Metro requires and reuploads are discovered', t => {
  const root = temporaryProject(t);
  upload(root, 'ba_aa..mp4');
  prepareMaddSoundAssets(root);
  assert.equal(bundledPaths(root).length, 1);
  fs.unlinkSync(path.join(root, 'assets', 'audio', 'ba_aa..mp4'));
  prepareMaddSoundAssets(root);
  assert.deepEqual(bundledPaths(root), []);
  upload(root, 'ba_aa..mp4');
  prepareMaddSoundAssets(root);
  assert.deepEqual(bundledPaths(root), ['assets/audio/ba_aa..mp4']);
});

test('a conflicting audio path is preserved and omitted instead of breaking bundling', t => {
  const root = temporaryProject(t);
  fs.mkdirSync(path.join(root, 'assets'));
  fs.writeFileSync(path.join(root, 'assets', 'audio'), 'user-owned conflicting file');
  prepareMaddSoundAssets(root);
  assert.deepEqual(bundledPaths(root), []);
  assert.equal(fs.readFileSync(path.join(root, 'assets', 'audio'), 'utf8'), 'user-owned conflicting file');
});

test('Madd runtime consumes only the verified manifest and config prepares it before Metro', () => {
  const root = path.resolve(__dirname, '..');
  const service = fs.readFileSync(path.join(root, 'services', 'maddAudio.ts'), 'utf8');
  const config = fs.readFileSync(path.join(root, 'app.config.js'), 'utf8');
  assert.match(service, /import \{ maddSoundAssets \} from '@\/constants\/maddSoundAssets'/);
  assert.equal(service.includes("require('../assets/audio/"), false);
  assert.match(config, /require\('\.\/scripts\/prepare-madd-assets'\)/);
  assert.ok(config.indexOf('prepareMaddSoundAssets(__dirname);') < config.indexOf('module.exports'));
});
