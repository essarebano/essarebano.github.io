import type { Meta, StoryObj } from '@storybook/react-vite';
import { CityVehicle, vehicles, ways } from './city';

const meta = {
  title: 'Makati/Vehicles',
  tags: ['!autodocs'],
  component: CityVehicle,
  args: {
    vehicle: 'jeepney',
    paint: 1,
    hour: 10,
    rain: 0,
    braking: false,
    hazard: false,
    heading: 'right',
  },
  argTypes: {
    vehicle: { control: 'select', options: vehicles },
    heading: { control: 'inline-radio', options: ways },
    paint: { control: { type: 'range', min: 1, max: 40, step: 1 } },
    hour: { control: { type: 'range', min: 0, max: 24, step: 0.5 } },
    rain: { control: { type: 'range', min: 0, max: 1, step: 0.1 } },
  },
} satisfies Meta<typeof CityVehicle>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Jeepney: Story = {};
export const JeepneyAtNight: Story = {
  name: 'Jeepney at night',
  args: { hour: 21, braking: true },
};
export const Bus: Story = { args: { vehicle: 'bus' } };
export const DeliveryRider: Story = {
  name: 'Delivery rider',
  args: { vehicle: 'delivery' },
};
export const Digger: Story = { args: { vehicle: 'digger' } };
