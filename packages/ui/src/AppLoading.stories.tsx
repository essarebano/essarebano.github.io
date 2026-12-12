import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppLoading } from './AppLoading';

const meta = {
  title: 'Desktop/AppLoading',
  component: AppLoading,
  args: { title: 'Terminal' },
} satisfies Meta<typeof AppLoading>;
export default meta;
export const Pending: StoryObj<typeof meta> = {};
export const ReducedMotion: StoryObj<typeof meta> = {
  decorators: [
    (Story) => (
      <div data-motion="reduced">
        <Story />
      </div>
    ),
  ],
};
