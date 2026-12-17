const expo = require('jest-expo/jest-preset');

/**
 * Libraries that ship only modern `import` syntax, which Jest cannot read until Babel converts it.
 * MSW is left out on purpose: it crashes on a phone, so a test that loads it must fail.
 */
const CONVERT = ['nativewind', 'lucide-react-native'];

const [libraries, ...others] = expo.transformIgnorePatterns;
const babel = expo.transform['\\.[jt]sx?$'];

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // The first test of a file loads the whole app, which is slow on a cold start.
  testTimeout: 60_000,
  testMatch: ['<rootDir>/src/**/*.test.ts?(x)'],
  moduleNameMapper: { '\\.css$': '<rootDir>/jest.no-css.js' },
  transform: { ...expo.transform, '\\.mjs$': babel },
  transformIgnorePatterns: [libraries.replace('.pnpm|', `.pnpm|${CONVERT.join('|')}|`), ...others],
};
