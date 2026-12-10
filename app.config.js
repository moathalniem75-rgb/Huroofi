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
const { generateFontGuides } = require('./scripts/generate-font-guides');
// Local build-time extraction from the same bundled font as the UI.
// Writes constants/fontDrawingGuides.json only; never reads/writes audio.
generateFontGuides(__dirname);
prepareAssets(__dirname);

module.exports = ({ config }) => ({
  ...config,
  // Restore the native build plugin automatically once installation completes.
  plugins: (config.plugins || []).filter(plugin => {
    const name = Array.isArray(plugin) ? plugin[0] : plugin;
    return name !== 'expo-build-properties' || buildPropertiesReady;
  }),
});

