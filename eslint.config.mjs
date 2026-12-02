import tseslint from 'typescript-eslint';

const privateWorkspacePaths = [
  { regex: '^@portfolio/[^/]+/', message: 'Use the workspace package’s public entry point.' },
  {
    regex: '(?:^|/)(?:apps|packages)/[^/]+/src(?:/|$)|^(?:\\.\\./)+[^./][^/]*/src(?:/|$)',
    message: 'Import other workspaces by package name.',
  },
];

export default tseslint.config(
  { ignores: ['**/dist/', 'playwright-report/', 'test-results/'] },
  ...tseslint.configs.recommended,
  {
    files: ['apps/**/*.{ts,tsx}', 'packages/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: privateWorkspacePaths }],
    },
  },
  {
    files: ['packages/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          ...privateWorkspacePaths,
          { regex: '^@portfolio/web(?:/|$)|(?:^|/)apps/', message: 'Workspace packages cannot import the web application.' },
        ],
      }],
    },
  },
);
