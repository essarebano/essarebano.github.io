import type { Meta, StoryObj } from '@storybook/react-vite';
import { CityPlace, CitySurprise, encounters, placeIds } from './city';

const meta = {
  title: 'Makati/Places',
  tags: ['!autodocs'],
  component: CityPlace,
  args: { place: 'station', hour: 10, weather: 'clear' },
  argTypes: {
    place: { control: 'select', options: placeIds },
    hour: { control: { type: 'range', min: 0, max: 24, step: 0.5 } },
    weather: { control: 'inline-radio', options: ['clear', 'rain', 'flood'] },
  },
} satisfies Meta<typeof CityPlace>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Station: Story = {};
export const Park: Story = { args: { place: 'park' } };
export const NightMarket: Story = {
  name: 'Night market',
  args: { place: 'market', hour: 20 },
};
export const FloodedUnderpass: Story = {
  name: 'Flooded underpass',
  args: { place: 'underpass', weather: 'flood' },
};
export const WholeMiniature: Story = {
  name: 'Whole miniature',
  args: { place: 'city' },
};
export const Surprises: StoryObj<typeof CitySurprise> = {
  args: { surprise: 'balloon' },
  argTypes: {
    surprise: { control: 'inline-radio', options: encounters },
    ...Object.fromEntries(
      ['place', 'hour', 'weather'].map((name) => [
        name,
        { table: { disable: true } },
      ]),
    ),
  },
  render: ({ surprise }) => <CitySurprise surprise={surprise} />,
};
