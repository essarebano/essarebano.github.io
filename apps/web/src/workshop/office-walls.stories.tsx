import type { Meta, StoryObj } from '@storybook/react-vite';
import { OfficePiece, times } from './office';
import { steps } from './turntable';

/** Every piece on this page. The coverage test reads this list. */
const shown = [
  'window',
  'board',
  'calendar',
  'clock',
  'robot',
  'hanging',
  'door',
  'bag',
  'shell',
] as const;
const meta = {
  title: 'Office/Walls and doors',
  tags: ['!autodocs'],
  component: OfficePiece,
  args: { piece: 'window', time: 'day', on: true, step: 'pixels' },
  argTypes: {
    piece: { control: 'select', options: shown },
    time: { control: 'inline-radio', options: times },
    step: { control: 'inline-radio', options: steps },
    channel: { table: { disable: true } },
  },
} satisfies Meta<typeof OfficePiece>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Window: Story = { args: { time: 'sunset' } };
export const Corkboard: Story = { args: { piece: 'board' } };
export const WallClock: Story = {
  name: 'Wall clock',
  args: { piece: 'clock' },
};
export const Robot: Story = { args: { piece: 'robot' } };
export const Door: Story = { args: { piece: 'door' } };
export const EmptyRoom: Story = {
  name: 'Empty room',
  args: { piece: 'shell' },
};
