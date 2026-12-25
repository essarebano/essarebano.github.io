import type { Meta, StoryObj } from '@storybook/react-vite';
import { CityStall, kitchens } from './city';

const meta = {
  title: 'Makati/Food stalls',
  tags: ['!autodocs'],
  component: CityStall,
  args: { stall: 'barbecue', hour: 18 },
  argTypes: {
    stall: { control: 'inline-radio', options: kitchens },
    hour: { control: { type: 'range', min: 0, max: 24, step: 0.5 } },
  },
} satisfies Meta<typeof CityStall>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Barbecue: Story = {};
export const Coffee: Story = { args: { stall: 'coffee', hour: 8 } };
export const Juice: Story = { args: { stall: 'juice', hour: 12 } };
export const StreetFood: Story = {
  name: 'Street food',
  args: { stall: 'streetFood', hour: 17 },
};
