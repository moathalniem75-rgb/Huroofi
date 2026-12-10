const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');

function loadSource(relative, requireModule = name => { throw new Error(`Unexpected import: ${name}`); }) {
 const source = fs.readFileSync(path.join(root, relative), 'utf8');
 const js = ts.transpileModule(source, { compilerOptions: {
  module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true,
 } }).outputText;
 const module = { exports: {} };
 vm.runInNewContext(js, {
  module, exports: module.exports, require: requireModule,
  Uint8Array, ArrayBuffer, DataView, console: { info() {}, error() {} },
 }, { filename: relative });
 return module.exports;
}
const bytesApi = loadSource('services/fontBytes.ts');

// These are API-contract fixtures, not a claim of testing the OnSpace host.
test('base64 decoding needs neither Buffer nor atob on the phone', () => {
 const original = Uint8Array.from({ length: 256 }, (_, index) => index);
 const base64 = Buffer.from(original).toString('base64');
 assert.deepEqual(bytesApi.decodeFontBase64(base64), original);
 assert.deepEqual(bytesApi.decodeFontBase64(`\n${base64}\n`), original);
 assert.deepEqual(bytesApi.decodeFontBase64('AQI'), Uint8Array.of(1, 2));
 for (const invalid of ['A', '@@@@', 'AQ===']) {
  assert.throws(() => bytesApi.decodeFontBase64(invalid), /invalid base64/);
 }
});

test('original Expo root API reads the private font with base64 encoding', async () => {
 const calls = [];
 const result = await bytesApi.readFontFileBytes({
  readAsStringAsync: async (uri, options) => { calls.push([uri, options.encoding]); return 'AQID'; },
 }, 'file:///private/Cairo.ttf');
 assert.deepEqual(result, Uint8Array.of(1, 2, 3));
 assert.deepEqual(calls, [['file:///private/Cairo.ttf', 'base64']]);
});

test('new Expo File API never calls the deprecated root shim', async () => {
 let deprecatedCalls = 0;
 const result = await bytesApi.readFontFileBytes({
  File: class {
   constructor(uri) { assert.equal(uri, 'file:///private/Cairo.ttf'); }
   async bytes() { return Uint8Array.of(4, 5, 6); }
  },
  readAsStringAsync: async () => { deprecatedCalls++; throw new Error('Deprecated API'); },
 }, 'file:///private/Cairo.ttf');
 assert.deepEqual(result, Uint8Array.of(4, 5, 6));
 assert.equal(deprecatedCalls, 0);
});

test('new File arrayBuffer and base64 capabilities are also supported', async () => {
 const uri = 'file:///private/Cairo.ttf';
 const fromArrayBuffer = await bytesApi.readFontFileBytes({
  File: class { async arrayBuffer() { return Uint8Array.of(7, 8).buffer; } },
 }, uri);
 const fromBase64 = await bytesApi.readFontFileBytes({
  File: class { async base64() { return 'Bwg='; } },
 }, uri);
 assert.deepEqual(fromArrayBuffer, Uint8Array.of(7, 8));
 assert.deepEqual(fromBase64, Uint8Array.of(7, 8));
});

test('unsupported and empty files fail explicitly instead of returning bad guides', async () => {
 await assert.rejects(bytesApi.readFontFileBytes({}, 'file:///private/Cairo.ttf'), /compatible Expo filesystem/);
 await assert.rejects(bytesApi.readFontFileBytes({
  readAsStringAsync: async () => '',
 }, 'file:///private/Cairo.ttf'), /empty or unreadable/);
});

test('native reader imports the filesystem only when the font is requested', async () => {
 let filesystemLoads = 0;
 const native = loadSource('services/fontFile.native.ts', name => {
  if (name === 'expo-asset') return { Asset: { fromModule: () => ({ localUri: 'file:///private/Cairo.ttf' }) } };
  if (name === '@expo-google-fonts/cairo') return { Cairo_700Bold: 1 };
  if (name === './fontBytes') return bytesApi;
  if (name === 'expo-file-system') {
   filesystemLoads++;
   return { readAsStringAsync: async () => 'AQID' };
  }
  throw new Error(`Unexpected import: ${name}`);
 });
 assert.equal(filesystemLoads, 0);
 assert.deepEqual(await native.readBundledFont(), Uint8Array.of(1, 2, 3));
 assert.equal(filesystemLoads, 1);
});

test('font guide module can initialize when a preview host lacks font filesystem support', async () => {
 let nativeLoads = 0;
 const service = loadSource('services/fontDrawingGuides.ts', name => {
  if (name === '@/constants/fontDrawingGuides.json') return { guides: {}, checks: [] };
  if (name === './traceRecognition') return {};
  if (name === './fontFile') { nativeLoads++; throw new Error('Preview filesystem unavailable'); }
  throw new Error(`Unexpected import: ${name}`);
 });
 assert.equal(nativeLoads, 0, 'Router startup must not initialize the native font reader');
 await assert.rejects(service.loadFontDrawingGuides(), /Preview filesystem unavailable/);
 // A caught error resets the pending cache, allowing the existing retry UI.
 await assert.rejects(service.loadFontDrawingGuides(), /Preview filesystem unavailable/);
 assert.equal(nativeLoads, 2);
});

test('font readers no longer depend on SDK-specific subpaths or a Buffer package', () => {
 for (const relative of ['services/fontFile.native.ts', 'services/fontFile.web.ts', 'services/fontDrawingGuides.ts']) {
  const source = fs.readFileSync(path.join(root, relative), 'utf8');
  assert.equal(/['"]expo-file-system\/legacy['"]/.test(source), false, relative);
  assert.equal(/(?:from\s*|require\s*\()['"]buffer['"]/.test(source), false, relative);
 }
});
