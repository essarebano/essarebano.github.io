import type { Meta, StoryObj } from '@storybook/react-vite';
import { OfficePiece, times } from './office';
import { steps } from './turntable';

/** Every piece on this page. The coverage test reads this list. */
const shown = [
  'computer',
  'portrait',
  'laptop',
  'mini',
  'kvm',
  'keyboard',
  'lights',
  'music',
  'coffee',
] as const;
const meta = {
  title: 'Office/On the desk',
  tags: ['!autodocs'],
  component: OfficePiece,
  args: { piece: 'computer', time: 'day', on: true, step: 'pixels' },
  argTypes: {
    piece: { control: 'select', options: shown },
    time: { control: 'inline-radio', options: times },
    step: { control: 'inline-radio', options: steps },
    channel: { table: { disable: true } },
  },
} satisfies Meta<typeof OfficePiece>;
export default meta;
type Story = StoryObj<typeof meta>;

export const MainMonitor: Story = { name: 'Main monitor' };
export const PortraitMonitor: Story = {
  name: 'Portrait monitor',
  args: { piece: 'portrait' },
};
export const Laptop: Story = { args: { piece: 'laptop' } };
export const Keyboard: Story = { args: { piece: 'keyboard' } };
export const Coffee: Story = { args: { piece: 'coffee' } };
