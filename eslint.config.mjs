import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/dist/', 'playwright-report/', 'test-results/'] },
  ...tseslint.configs.recommended,
  {
    files: ['apps/**/*.ts', 'apps/**/*.tsx', 'packages/**/*.ts', 'packages/**/*.tsx'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          group: ['@portfolio/*/*', '**/packages/*/src', '**/packages/*/src/**'],
          message: 'Use the workspace package’s public entry point.',
        }],
      }],
    },
  },
);
