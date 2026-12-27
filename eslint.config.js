import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist/', 'dist-demo/', 'node_modules/', '.wrangler/', 'frontend/app/hot.js'] },
  js.configs.recommended,
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: { ...globals.browser } },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-var': 'error',
      'prefer-const': 'error',
      'no-implicit-globals': 'error',
      'no-eval': 'error',
      'no-new-func': 'error',
    },
  },
  { files: ['tools/**', 'tests/**', 'eslint.config.js'], languageOptions: { globals: { ...globals.node } } },
  { files: ['functions/**', 'backend/**'], languageOptions: { globals: { ...globals.serviceworker } } },
];
