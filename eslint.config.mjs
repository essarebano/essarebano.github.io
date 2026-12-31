import tseslint from 'typescript-eslint';

const privateWorkspacePaths = [
  {
    regex: '^@portfolio/[^/]+/',
    message: 'Use the workspace package’s public entry point.',
  },
  {
    regex:
      '(?:^|/)(?:apps|packages)/[^/]+/src(?:/|$)|^(?:\\.\\./)+[^./][^/]*/src(?:/|$)',
    message: 'Import other workspaces by package name.',
  },
];

const workspace = {
  rules: {
    'dynamic-import-boundaries': {
      meta: {
        type: 'problem',
        schema: [
          {
            type: 'array',
            items: {
              type: 'object',
              required: ['regex', 'message'],
              properties: {
                regex: { type: 'string' },
                message: { type: 'string' },
              },
              additionalProperties: false,
            },
          },
        ],
        messages: {
          literalRequired:
            'Use a fixed module path so the import can be checked.',
          restricted: '{{reason}}',
        },
      },
      create(context) {
        const restrictions = context.options[0].map(({ regex, message }) => ({
          pattern: new RegExp(regex),
          message,
        }));

        return {
          ImportExpression({ source }) {
            const path =
              source.type === 'TemplateLiteral' &&
              source.expressions.length === 0
                ? source.quasis[0].value.cooked
                : source.value;

            if (typeof path !== 'string') {
              context.report({ node: source, messageId: 'literalRequired' });
              return;
            }

            const restriction = restrictions.find(({ pattern }) =>
              pattern.test(path),
            );
            if (restriction) {
              context.report({
                node: source,
                messageId: 'restricted',
                data: { reason: restriction.message },
              });
            }
          },
        };
      },
    },
  },
};

function importRules(patterns) {
  return {
    'no-restricted-imports': ['error', { patterns }],
    'workspace/dynamic-import-boundaries': ['error', patterns],
  };
}

const packageRules = [
  ...privateWorkspacePaths,
  {
    regex: '^@portfolio/web(?:/|$)|(?:^|/)apps/',
    message: 'Workspace packages cannot import the web application.',
  },
];

export default tseslint.config(
  { ignores: ['**/dist/', 'playwright-report/', 'test-results/'] },
  ...tseslint.configs.recommended,
  {
    files: ['apps/**/*.{js,ts,tsx}', 'packages/**/*.{js,ts,tsx}'],
    plugins: { workspace },
    rules: importRules(privateWorkspacePaths),
  },
  {
    files: ['packages/**/*.{js,ts,tsx}'],
    rules: importRules(packageRules),
  },
  {
    files: ['packages/ui/**/*.{js,ts,tsx}'],
    rules: importRules([
      ...packageRules,
      {
        regex: '^@portfolio/',
        message: 'UI components receive data and callbacks from the host.',
      },
    ]),
  },
  {
    files: ['packages/{runtime,shell,filesystem}/**/*.{js,ts,tsx}'],
    rules: importRules([
      ...packageRules,
      {
        regex: '^(?:@portfolio/ui|react(?:-dom)?)(?:/|$)',
        message: 'Keep runtime, shell and filesystem independent of the UI.',
      },
    ]),
  },
);
