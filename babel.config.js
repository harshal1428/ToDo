module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    // Must be listed last. Reanimated 4 uses the Worklets Babel plugin.
    'react-native-worklets/plugin',
  ],
};
