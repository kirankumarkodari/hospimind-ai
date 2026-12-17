const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

/** Metro is the bundler, as Vite is on web. 1rem is 16 px, as on web; NativeWind's own default is 14. */
module.exports = withNativeWind(getDefaultConfig(__dirname), { input: './global.css', inlineRem: 16 });
