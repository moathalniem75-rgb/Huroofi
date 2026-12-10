const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { ensureAssetDirectory } = require('./prepare-assets');

// Run locally with: node --test scripts/prepare-assets.test.js
function temporaryDirectory(t) {
 const root = fs.mkdtempSync(path.join(os.tmpdir(), 'huroofi-assets-'));
 t.after(() => fs.rmSync(root, { recursive: true, force: true }));
 return path.join(root, 'assets', 'audio');
}

test('creates the audio folder and supports repeated config evaluation', t => {
 const directory = temporaryDirectory(t);
 ensureAssetDirectory(directory);
 fs.writeFileSync(path.join(directory, 'letter_01.mp3'), 'user recording');
 ensureAssetDirectory(directory);
 assert.equal(fs.statSync(directory).isDirectory(), true);
 assert.equal(fs.readFileSync(path.join(directory, 'letter_01.mp3'), 'utf8'), 'user recording');
});

test('preserves a GitHub-created file before creating the audio folder', t => {
 const directory = temporaryDirectory(t);
 fs.mkdirSync(path.dirname(directory), { recursive: true });
 fs.writeFileSync(directory, 'original user content');
 ensureAssetDirectory(directory);
 assert.equal(fs.statSync(directory).isDirectory(), true);
 assert.equal(fs.readFileSync(`${directory}.github-original`, 'utf8'), 'original user content');
});

test('does not overwrite an existing backup', t => {
 const directory = temporaryDirectory(t);
 fs.mkdirSync(path.dirname(directory), { recursive: true });
 fs.writeFileSync(`${directory}.github-original`, 'older backup');
 fs.writeFileSync(`${directory}.github-original.1`, 'another backup');
 fs.writeFileSync(directory, 'new user content');
 ensureAssetDirectory(directory);
 assert.equal(fs.readFileSync(`${directory}.github-original`, 'utf8'), 'older backup');
 assert.equal(fs.readFileSync(`${directory}.github-original.1`, 'utf8'), 'another backup');
 assert.equal(fs.readFileSync(`${directory}.github-original.2`, 'utf8'), 'new user content');
 assert.equal(fs.statSync(directory).isDirectory(), true);
});
