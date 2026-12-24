import type { Preview } from '@storybook/react-vite';
import '../src/tokens.css';
import '../src/styles.css';

export default {
  tags: ['autodocs'],
  globalTypes: {
    theme: {
      toolbar: { title: 'Theme', items: ['light', 'dark'], dynamicTitle: true },
    },
  },
  initialGlobals: { theme: 'light' },
  decorators: [
    (Story, context) => (
      <div
        data-theme={context.globals.theme}
        className="bg-paper text-ink font-sans p-6"
      >
        <Story />
      </div>
    ),
  ],
} satisfies Preview;
