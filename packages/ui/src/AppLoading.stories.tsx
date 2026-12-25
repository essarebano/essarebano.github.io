import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppLoading } from './AppLoading';

const meta = {
  title: 'Desktop/AppLoading',
  parameters: {
    docs: {
      description: {
        component:
          'Shows that an app is on its way while its code loads. Use it only while something is pending and its length is unknown. If loading fails, show AppNotice instead.',
      },
    },
  },
  component: AppLoading,
  args: { title: 'Terminal' },
} satisfies Meta<typeof AppLoading>;
export default meta;
export const Pending: StoryObj<typeof meta> = {};
export const ReducedMotion: StoryObj<typeof meta> = {
  name: 'Reduced motion',
  decorators: [
    (Story) => (
      <div data-motion="reduced">
        <Story />
      </div>
    ),
  ],
};
