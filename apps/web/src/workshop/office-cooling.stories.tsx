import type { Meta, StoryObj } from '@storybook/react-vite';
import { OfficePiece, times } from './office';
import { steps } from './turntable';

/** Every piece on this page. The coverage test reads this list. */
const shown = ['fan', 'aircon', 'switcher'] as const;
const meta = {
  title: 'Office/Fan and aircon',
  tags: ['!autodocs'],
  component: OfficePiece,
  args: { piece: 'fan', time: 'day', on: true, step: 'pixels' },
  argTypes: {
    piece: { control: 'select', options: shown },
    time: { control: 'inline-radio', options: times },
    step: { control: 'inline-radio', options: steps },
    channel: { table: { disable: true } },
  },
} satisfies Meta<typeof OfficePiece>;
export default meta;
type Story = StoryObj<typeof meta>;

export const ElectricFan: Story = { name: 'Electric fan' };
export const Aircon: Story = { args: { piece: 'aircon' } };
export const Timer: Story = { args: { piece: 'switcher' } };
