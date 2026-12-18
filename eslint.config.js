// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const reactNative = require('eslint-plugin-react-native');

const sizeLimit = (max) => ['error', { max, skipBlankLines: true, skipComments: true }];

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*'],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'react-native': reactNative },
    rules: {
      'max-lines': sizeLimit(150),
      'max-lines-per-function': sizeLimit(80),
      complexity: ['error', 10],
      'max-depth': ['error', 3],
      '@typescript-eslint/no-explicit-any': 'error',
      'react-native/no-color-literals': 'error',
      'react-native/no-inline-styles': 'error',
      'react-native/no-unused-styles': 'error',
    },
  },
  {
    // Screens (Expo Router routes) are capped lower than other files.
    files: ['src/app/**/*.{ts,tsx}'],
    rules: { 'max-lines': sizeLimit(120) },
  },
  {
    // Test files: describe blocks and fixtures can be long.
    files: ['src/**/*.test.{ts,tsx}'],
    rules: { 'max-lines': 'off', 'max-lines-per-function': 'off' },
  },
]);
