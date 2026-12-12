import type { Meta, StoryObj } from '@storybook/react-vite';
import { Icon } from './Icon';
const meta = {
  component: Icon,
  title: 'Desktop/Icon',
  args: { name: 'desktop' },
  decorators: [
    (Story) => (
      <div className="size-14">
        <Story />
      </div>
    ),
  ],
  argTypes: {
    name: {
      control: 'select',
      options: [
        'desktop',
        'profile',
        'projects',
        'terminal',
        'files',
        'editor',
        'architecture',
        'settings',
      ],
    },
  },
} satisfies Meta<typeof Icon>;
export default meta;
export const Pictogram: StoryObj<typeof meta> = {};
