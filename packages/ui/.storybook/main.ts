import type { StorybookConfig } from '@storybook/react-vite';
import tailwind from '@tailwindcss/vite';

export default {
  framework: '@storybook/react-vite',
  stories: ['../src/**/*.stories.tsx'],
  addons: ['@storybook/addon-docs'],
  core: { disableTelemetry: true },
  viteFinal(config) {
    config.plugins = [...(config.plugins ?? []), tailwind()];
    return config;
  },
} satisfies StorybookConfig;
