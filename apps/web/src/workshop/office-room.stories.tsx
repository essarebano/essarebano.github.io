import type { Meta, StoryObj } from '@storybook/react-vite';
import { airs, Backdrops, OfficeIcons, OfficeRoom, times } from './office';

const meta = {
  title: 'Office/The room',
  tags: ['!autodocs'],
  component: OfficeRoom,
  args: { view: '3d', time: 'day', lamps: true, air: 'still' },
  argTypes: {
    sunbathe: { table: { disable: true } },
    view: { control: 'inline-radio', options: ['3d', '2d'] },
    air: { control: 'inline-radio', options: airs },
    time: { control: 'inline-radio', options: times },
  },
} satisfies Meta<typeof OfficeRoom>;
export default meta;
type Story = StoryObj<typeof meta>;

export const In3D: Story = { name: 'In 3D' };
export const In2D: Story = { name: 'In 2D', args: { view: '2d' } };
export const AtNight: Story = {
  name: 'At night',
  args: { view: '2d', time: 'night' },
};
export const Sunbath: Story = {
  args: { time: 'morning', sunbathe: true },
  argTypes: {
    time: { control: 'inline-radio', options: ['morning', 'day', 'sunset'] },
  },
};
export const MovingAir: Story = { name: 'Moving air', args: { air: 'fan' } };
export const Icons: Story = {
  parameters: { controls: { disable: true } },
  render: () => <OfficeIcons />,
};
export const Pictures: Story = {
  parameters: { controls: { disable: true } },
  render: () => <Backdrops />,
};
