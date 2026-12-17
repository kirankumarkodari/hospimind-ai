import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/generated/**',
      '**/node_modules/**',
      '**/.expo/**',
      '**/public/mockServiceWorker.js',
      '**/{babel,metro,jest}.config.js',
      '**/jest.no-css.js',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    // The phone's bundler does not drop unused code: one import from the whole library loads every icon.
    files: ['apps/mobile/**/*.tsx', 'packages/ui-native/**/*.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        { name: 'lucide-react-native', message: "Import one icon: 'lucide-react-native/icons/bell'." },
      ],
    },
  },
);
