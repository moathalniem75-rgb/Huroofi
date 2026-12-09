const { withAndroidManifest } = require('@expo/config-plugins');
module.exports = function withZeroPermissions(config) {
 return withAndroidManifest(config, config => {
  const manifest=config.modResults.manifest;
  manifest.$ = { ...manifest.$, 'xmlns:tools':'http://schemas.android.com/tools' };
  // removeAll applies to every library contribution, not only a known list.
  manifest['uses-permission']=[{$:{'tools:node':'removeAll'}}];
  manifest['uses-permission-sdk-23']=[{$:{'tools:node':'removeAll'}}];
  manifest['uses-permission-sdk-m']=[{$:{'tools:node':'removeAll'}}];
  for(const app of manifest.application || []) {
   app.$ = {...app.$,'android:allowBackup':'false','android:fullBackupContent':'false'};
   delete app.$['android:dataExtractionRules'];
  }
  return config;
 });
};
