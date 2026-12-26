const { withAndroidManifest, withAppBuildGradle } = require('@expo/config-plugins');
const policy = require('../constants/androidPermissionPolicy.json');
const marker = '// Huroofi release permission audit';

// Keep the historical plugin filename, but use targeted merger rules, NEVER removeAll.
module.exports = function withZeroPermissions(config) {
 config = withAndroidManifest(config, mod => {
  const manifest = mod.modResults.manifest;
  manifest.$ = { ...manifest.$, 'xmlns:tools': 'http://schemas.android.com/tools' };
  const allowed = new Set(policy.allowed);
  const blocked = new Set(policy.blocked);
  const tags = ['uses-permission', 'uses-permission-sdk-23', 'uses-permission-sdk-m'];
  // Also block newly encountered source health permissions; unknown library additions
  // are rejected by the final RELEASE audit below instead of blindly stripping them.
  for (const tag of tags) for (const node of manifest[tag] || []) {
   const name = node.$?.['android:name'] || '';
   if (name.startsWith('android.permission.health.')) blocked.add(name);
  }
  for (const tag of tags) {
   manifest[tag] = (manifest[tag] || []).filter(node => {
    const name = node.$?.['android:name'];
    return node.$?.['tools:node'] !== 'removeAll' && !blocked.has(name) && !allowed.has(name);
   });
   manifest[tag].push(...[...blocked].map(name => ({ $: { 'android:name': name, 'tools:node': 'remove' } })));
  }
  manifest['uses-permission'].push(...policy.allowed.map(name => ({ $: { 'android:name': name } })));
  for (const app of manifest.application || []) {
   app.$ = { ...app.$, 'android:allowBackup': 'false', 'android:fullBackupContent': 'false' };
   delete app.$['android:dataExtractionRules'];
  }
  return mod;
 });
 return withAppBuildGradle(config, mod => {
  if (mod.modResults.language !== 'groovy') throw new Error('Huroofi permission audit requires the Expo Groovy app Gradle template.');
  if (!mod.modResults.contents.includes(marker)) {
   // Android Components API uses the actual merged RELEASE manifest artifact.
   // The audit task depends on the merger via the artifact provider; packaging
   // depends on the audit, so a new disallowed SDK permission fails the build.
   const required = policy.allowed.map(name => `'${name}'`).join(', ');
   mod.modResults.contents += `
${marker}
androidComponents {
 onVariants(selector().withBuildType('release')) { variant ->
  def manifestArtifact = variant.artifacts.get(com.android.build.api.artifact.SingleArtifact.MERGED_MANIFEST.INSTANCE)
  def capitalized = variant.name.capitalize()
  def audit = tasks.register("verifyHuroofi\${capitalized}Permissions") {
   inputs.file(manifestArtifact)
   doLast {
    def factory = javax.xml.parsers.DocumentBuilderFactory.newInstance()
    factory.setNamespaceAware(true)
    factory.setFeature('http://apache.org/xml/features/disallow-doctype-decl', true)
    def document = factory.newDocumentBuilder().parse(manifestArtifact.get().asFile)
    def androidNs = 'http://schemas.android.com/apk/res/android'
    def packageName = document.documentElement.getAttribute('package')
    def required = [${required}] as Set
    def allowed = new HashSet(required)
    allowed.add(packageName + '.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION')
    def seen = [] as Set
    ['uses-permission', 'uses-permission-sdk-23', 'uses-permission-sdk-m'].each { tag ->
     def nodes = document.getElementsByTagName(tag)
     for (int index = 0; index < nodes.length; index++) {
      def node = nodes.item(index)
      if (node.hasAttributeNS('http://schemas.android.com/tools', 'node')) throw new GradleException('Huroofi audit received an unmerged permission directive')
      def permission = node.getAttributeNS(androidNs, 'name')
      if (!allowed.contains(permission)) throw new GradleException('Huroofi disallowed or unreviewed release permission: ' + permission)
      seen.add(permission)
     }
    }
    if (!seen.containsAll(required)) throw new GradleException('Huroofi required playback/network permission missing: ' + (required - seen))
    def applications = document.getElementsByTagName('application')
    if (applications.length != 1 || applications.item(0).getAttributeNS(androidNs, 'allowBackup') != 'false') throw new GradleException('Huroofi private progress/audio backup must remain disabled')
    logger.lifecycle('Huroofi merged release permissions verified: ' + seen.join(', '))
   }
  }
  tasks.configureEach { task ->
   if (task.name in ["assemble\${capitalized}", "bundle\${capitalized}", "package\${capitalized}", "package\${capitalized}Bundle"]) task.dependsOn(audit)
  }
 }
}
`;
  }
  return mod;
 });
};
