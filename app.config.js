// Expo reads this config BEFORE installing missing dependencies.
// Keep the dependency discoverable without blocking that bootstrap step.
let buildPropertiesReady = false;
try {
  require('expo-build-properties');
  buildPropertiesReady = true;
} catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND') throw error;
}

const { prepareAssets } = require('./scripts/prepare-assets');
const { prepareMaddSoundAssets, prepareMaddIntroSoundAssets } = require('./scripts/prepare-madd-assets');
const { prepareSuccessSoundAsset } = require('./scripts/prepare-success-sound');
// Drawing now uses the corrected handwriting guides directly, so do not run
// the obsolete font-skeleton generator (or modify the font-guide artifact).
// Recording manifests contain only paths verified before Metro bundles them.
// Fetch ONLY missing Madd introduction MP4s during build preparation, then
// generate literal requires for verified local files before Metro resolves them.
prepareMaddIntroSoundAssets(__dirname);
prepareMaddSoundAssets(__dirname);
prepareAssets(__dirname);
prepareSuccessSoundAsset(__dirname);

const permissionPolicy = require('./constants/androidPermissionPolicy.json');

module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    permissions: permissionPolicy.allowed,
    blockedPermissions: [...new Set([
      ...(config.android?.blockedPermissions || []).filter(name => !permissionPolicy.allowed.includes(name)),
      ...permissionPolicy.blocked,
    ])],
  },
  // Restore the native build plugin automatically once installation completes.
  plugins: (config.plugins || []).filter(plugin => {
    const name = Array.isArray(plugin) ? plugin[0] : plugin;
    return name !== 'expo-build-properties' || buildPropertiesReady;
  }),
});

