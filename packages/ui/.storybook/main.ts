import type { StorybookConfig } from '@storybook/react-vite';
import tailwind from '@tailwindcss/vite';

export default {
  framework: '@storybook/react-vite',
  stories: ['../src/**/*.stories.tsx'],
  // The published catalog finds the fonts and logo beside it on the site.
  staticDirs: (dirs, { configType }) =>
    configType === 'DEVELOPMENT'
      ? [...(dirs ?? []), '../../../apps/web/public']
      : (dirs ?? []),
  storySorts: [{ order: ['Introduction', 'Foundations'] }],
  addons: ['@storybook/addon-docs'],
  core: { disableTelemetry: true },
  viteFinal(config) {
    config.plugins = [...(config.plugins ?? []), tailwind()];
    return config;
  },
} satisfies StorybookConfig;
