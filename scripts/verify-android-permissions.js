const { AndroidConfig } = require('@expo/config-plugins');
const policy = require('../constants/androidPermissionPolicy.json');
function verifyManifest(manifest) {
 const packageName = manifest.$?.package;
 if (!packageName) throw new Error('Missing merged manifest package');
 const allowed = new Set([...policy.allowed, `${packageName}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`]);
 const seen = new Set();
 for (const tag of ['uses-permission', 'uses-permission-sdk-23', 'uses-permission-sdk-m']) {
  for (const node of manifest[tag] || []) {
   if (node.$?.['tools:node']) throw new Error('Provide the MERGED/packaged release manifest, not a source manifest with removal directives');
   const name = node.$?.['android:name'];
   if (!allowed.has(name)) throw new Error(`Disallowed or unreviewed permission: ${name}`);
   seen.add(name);
  }
 }
 for (const name of policy.allowed) if (!seen.has(name)) throw new Error(`Missing required permission: ${name}`);
 if (manifest.application?.[0]?.$?.['android:allowBackup'] !== 'false') throw new Error('Android backup must be disabled');
 return [...seen];
}
module.exports = { verifyManifest };
if (require.main === module) {
 const filename = process.argv[2];
 if (!filename) { console.error('Usage: node scripts/verify-android-permissions.js <merged-or-bundletool-release-manifest.xml>'); process.exitCode = 1; }
 else AndroidConfig.Manifest.readAndroidManifestAsync(filename).then(result => {
  console.log(`Verified release permissions: ${verifyManifest(result.manifest).join(', ')}`);
 }).catch(error => { console.error(error.message); process.exitCode = 1; });
}
