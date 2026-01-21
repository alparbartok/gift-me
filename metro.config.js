const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Add resolver for react-dom stub (required for @gluestack-ui/themed)
// @react-aria/utils imports from react-dom which doesn't exist in React Native
config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  'react-dom': path.resolve(__dirname, 'shims/react-dom.js'),
};

module.exports = withNativeWind(config, { input: './global.css' });
