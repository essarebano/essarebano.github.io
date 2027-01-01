import type { Meta, StoryObj } from '@storybook/react-vite';
import { RaceMap, RaceRoad, times } from './office';
import { areas, sights, type RoadMap } from './pieces';

const meta = {
  title: 'Office/Racing game road',
  tags: ['!autodocs'],
  component: RaceRoad,
  args: {
    sight: 'traffic jam',
    area: 'city',
    weather: 'clear',
    hearts: 3,
    time: 'day',
    view: 'chase',
  },
  argTypes: {
    sight: { control: 'select', options: sights },
    area: { control: 'select', options: areas },
    weather: { control: 'inline-radio', options: ['clear', 'rain', 'mist'] },
    hearts: { control: { type: 'range', min: 0, max: 3, step: 1 } },
    time: { control: 'inline-radio', options: times },
    view: { control: 'inline-radio', options: ['chase', 'overhead'] },
  },
} satisfies Meta<typeof RaceRoad>;
export default meta;
type Story = StoryObj<typeof meta>;

export const TrafficJam: Story = { name: 'Traffic jam' };
export const RoadWorks: Story = {
  name: 'Road works',
  args: { sight: 'road works', area: 'town', time: 'morning' },
};
export const Checkpoint: Story = {
  args: { sight: 'checkpoint', area: 'rice fields', time: 'sunset' },
};
export const PoliceChase: Story = {
  name: 'Police chase',
  args: { sight: 'police chase', time: 'night', hearts: 2 },
};
export const JeepneyFiesta: Story = {
  name: 'Jeepney fiesta',
  args: { sight: 'jeepney fiesta', area: 'town' },
};
export const Motorcade: Story = {
  args: { sight: 'motorcade', time: 'sunset' },
};
export const CarabaoCrossing: Story = {
  name: 'Carabao crossing',
  args: { sight: 'carabao crossing', area: 'rice fields' },
};
export const SharpBend: Story = {
  name: 'Sharp bend',
  args: { sight: 'sharp bend', area: 'mountains', time: 'morning' },
};
export const Rival: Story = { args: { sight: 'Joy', area: 'beach' } };
export const Pickups: Story = {
  args: { sight: 'pickups', area: 'beach', hearts: 2 },
};
export const DroppedThings: Story = {
  name: 'Dropped things',
  args: { sight: 'dropped things', area: 'town' },
};
export const Rain: Story = {
  args: { sight: 'open road', area: 'rice fields', weather: 'rain' },
};
export const Mist: Story = {
  args: { sight: 'open road', area: 'mountains', weather: 'mist' },
};
export const FromAbove: Story = {
  name: 'From above',
  args: { sight: 'pickups', view: 'overhead' },
};
export const Map: StoryObj<RoadMap> = {
  args: { area: 'city', sign: 'checkpoint', away: 0.3, rival: true },
  argTypes: {
    sign: {
      control: 'select',
      options: [
        'nothing',
        'traffic jam',
        'road works',
        'checkpoint',
        'jeepney fiesta',
        'carabao crossing',
        'sharp bend',
      ],
    },
    away: { control: { type: 'range', min: 0.05, max: 0.6, step: 0.05 } },
  },
  parameters: { controls: { include: ['area', 'sign', 'away', 'rival'] } },
  render: ({ area, sign, away, rival }) => (
    <RaceMap area={area} sign={sign} away={away} rival={rival} />
  ),
};
