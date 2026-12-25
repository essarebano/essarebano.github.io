import type { StorybookConfig } from '@storybook/react-vite';

export default {
  // The art and the apps live with the site, which this package cannot import.
  // The site lends its stories, and the settings that keep them harmless.
  framework: {
    name: '@storybook/react-vite',
    options: {
      builder: { viteConfigPath: '../../apps/web/storybook.vite.ts' },
    },
  },
  stories: [
    '../src/**/*.stories.tsx',
    '../../../apps/web/src/workshop/*.@(mdx|stories.tsx)',
  ],
  // The published catalog finds the fonts and logo beside it on the site.
  staticDirs: (dirs, { configType }) =>
    configType === 'DEVELOPMENT'
      ? [...(dirs ?? []), '../../../apps/web/public']
      : (dirs ?? []),
  storySorts: [
    {
      order: [
        'Introduction',
        'Office',
        ['The room'],
        'Hammy',
        'Makati',
        'Terminal',
        'Portfolio',
        'Desktop',
        'Foundations',
        'Controls',
      ],
    },
  ],
  addons: ['@storybook/addon-docs'],
  core: { disableTelemetry: true },
} satisfies StorybookConfig;
