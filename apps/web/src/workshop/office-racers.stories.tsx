import type { Meta, StoryObj } from '@storybook/react-vite';
import { RaceVehicle, times } from './office';
import { racers } from './pieces';

const meta = {
  title: 'Office/Racing game vehicles',
  tags: ['!autodocs'],
  component: RaceVehicle,
  args: {
    racer: 'Joy',
    color: 0,
    view: 'chase',
    side: 0.6,
    turn: 0,
    spin: false,
    time: 'day',
    empty: false,
  },
  argTypes: {
    racer: { control: 'select', options: racers },
    color: { control: { type: 'range', min: 0, max: 5, step: 1 } },
    view: { control: 'inline-radio', options: ['chase', 'overhead'] },
    side: { control: { type: 'range', min: -1, max: 1, step: 0.1 } },
    turn: { control: { type: 'range', min: 0, max: 360, step: 5 } },
    time: { control: 'inline-radio', options: times },
  },
} satisfies Meta<typeof RaceVehicle>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Joy: Story = {};
export const Hammy: Story = { args: { racer: 'Hammy', side: -0.6 } };
/** Front to back: the lights, the grille, the doors and the rims. */
export const Turntable: Story = {
  args: { racer: 'Hammy', side: 0, turn: 145, spin: true },
};
export const SedanFront: Story = {
  name: 'Sedan, from the front',
  args: { racer: 'sedan', side: 0, turn: 145, color: 2 },
};
export const JeepneyFront: Story = {
  name: 'Jeepney, from the front',
  args: { racer: 'jeepney', side: 0, turn: 145, color: 3 },
};
export const Paints: Story = {
  args: { racer: 'Hammy', side: 0.6, color: 4 },
};
export const Toto: Story = { args: { racer: 'Toto' } };
export const Bert: Story = { args: { racer: 'Bert' } };
export const Kamote: Story = { args: { racer: 'Kamote' } };
export const Nico: Story = { args: { racer: 'Nico', time: 'night' } };
export const Zigzag: Story = { args: { racer: 'Zigzag' } };
export const Jeepney: Story = { args: { racer: 'jeepney' } };
export const Police: Story = { args: { racer: 'police', time: 'night' } };
export const RoadRoller: Story = {
  name: 'Road roller',
  args: { racer: 'roller' },
};
export const Barrier: Story = { args: { racer: 'barrier' } };
export const Carabao: Story = { args: { racer: 'carabao' } };
export const FromAbove: Story = {
  name: 'From above',
  args: { racer: 'bus', view: 'overhead' },
};
