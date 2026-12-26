const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const policy = require('../constants/androidPermissionPolicy.json');
const { verifyManifest } = require('./verify-android-permissions');
function merged(extra = []) {
 return { $: { package: 'com.shaimaa.huroofi' }, 'uses-permission': [...policy.allowed, ...extra].map(name => ({ $: { 'android:name': name } })), application: [{ $: { 'android:allowBackup': 'false' } }] };
}
test('final manifest accepts only required normal permissions and AndroidX own signature permission', () => {
 assert.equal(verifyManifest(merged()).length, 3);
 assert.equal(verifyManifest(merged(['com.shaimaa.huroofi.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'])).length, 4);
 for (const permission of [...policy.blocked, 'android.permission.health.READ_FUTURE_DATA', 'vendor.permission.TRACKING']) {
  assert.throws(() => verifyManifest(merged([permission])), /Disallowed/);
 }
 const missing = merged(); missing['uses-permission'].shift(); assert.throws(() => verifyManifest(missing), /Missing required/);
});
test('targeted plugin keeps INTERNET and playback permissions, removes old removeAll, and covers SDK permission variants', () => {
 const manifest = merged(['android.permission.RECORD_AUDIO']);
 manifest['uses-permission-sdk-23'] = [{ $: { 'android:name': 'android.permission.CAMERA' } }];
 manifest['uses-permission-sdk-m'] = [{ $: { 'android:name': 'android.permission.health.READ_FUTURE_DATA' } }];
 manifest['uses-permission'].push({ $: { 'tools:node': 'removeAll' } });
 const config = { modResults: { manifest } }, module = { exports: {} };
 vm.runInNewContext(fs.readFileSync(path.join(root, 'plugins/withZeroPermissions.js'), 'utf8'), {
  module, require: name => name === '../constants/androidPermissionPolicy.json' ? policy : {
   withAndroidManifest: (config, callback) => callback(config), withAppBuildGradle: config => config,
  },
 });
 module.exports(config);
 for (const name of policy.allowed) {
  assert.ok(manifest['uses-permission'].some(node => node.$['android:name'] === name && !node.$['tools:node']));
  assert.equal(policy.blocked.includes(name), false);
 }
 for (const tag of ['uses-permission', 'uses-permission-sdk-23', 'uses-permission-sdk-m']) {
  assert.equal(manifest[tag].some(node => node.$['tools:node'] === 'removeAll'), false);
  for (const name of ['android.permission.CAMERA', 'android.permission.RECORD_AUDIO', 'android.permission.health.READ_FUTURE_DATA']) {
   assert.ok(manifest[tag].some(node => node.$['android:name'] === name && node.$['tools:node'] === 'remove'));
  }
 }
});
test('source config retains allowed permissions and does not opt into microphone/background playback', () => {
 const config = require('../app.json').expo;
 assert.deepEqual(config.android.permissions, policy.allowed);
 for (const name of policy.allowed) assert.equal(config.android.blockedPermissions.includes(name), false);
 assert.ok(config.plugins.some(plugin => Array.isArray(plugin) && plugin[0] === 'expo-av' && plugin[1].microphonePermission === false));
 assert.equal(config.plugins.at(-1), './plugins/withZeroPermissions');
 const runtime = fs.readFileSync(path.join(root, 'services/audioRuntime.ts'), 'utf8');
 assert.match(runtime, /staysActiveInBackground: false/);
 assert.match(runtime, /allowsRecordingIOS: false/);
 assert.equal(/request.*Permission|Recording\(/.test(runtime), false);
});
