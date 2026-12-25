import type { Meta, StoryObj } from '@storybook/react-vite';
import { OfficePiece, times } from './office';
import { steps } from './turntable';

/** Every piece on this page. The coverage test reads this list. */
const shown = [
  'desk',
  'chair',
  'couch',
  'table',
  'plant',
  'lamp',
  'cabinet',
  'bench',
  'media',
] as const;
const meta = {
  title: 'Office/Furniture',
  tags: ['!autodocs'],
  component: OfficePiece,
  args: { piece: 'chair', time: 'day', on: true, step: 'pixels' },
  argTypes: {
    piece: { control: 'select', options: shown },
    time: { control: 'inline-radio', options: times },
    step: { control: 'inline-radio', options: steps },
    channel: { table: { disable: true } },
  },
} satisfies Meta<typeof OfficePiece>;
export default meta;
type Story = StoryObj<typeof meta>;

export const DeskChair: Story = { name: 'Desk chair' };
export const Couch: Story = { args: { piece: 'couch' } };
export const StandingLamp: Story = {
  name: 'Standing lamp',
  args: { piece: 'lamp', time: 'night' },
};
export const HobbyCabinet: Story = {
  name: 'Hobby cabinet',
  args: { piece: 'cabinet' },
};
export const Desk: Story = { args: { piece: 'desk' } };
