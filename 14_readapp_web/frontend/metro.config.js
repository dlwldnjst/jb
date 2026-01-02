const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const config = getDefaultConfig(projectRoot);

// Add support for expo-router
config.resolver.unstable_enablePackageExports = true;

// Set EXPO_ROUTER_APP_ROOT for bundling with absolute path
process.env.EXPO_ROUTER_APP_ROOT = path.resolve(projectRoot, 'app');

module.exports = config;

