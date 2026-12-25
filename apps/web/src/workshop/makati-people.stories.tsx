import type { Meta, StoryObj } from '@storybook/react-vite';
import { CityDog, CityPerson, covers, poses, roles, ways } from './city';

const meta = {
  title: 'Makati/People',
  tags: ['!autodocs'],
  component: CityPerson,
  args: {
    role: 'taho',
    outfit: 3,
    pose: 'walk',
    cover: 'none',
    festive: false,
    hour: 9,
    heading: 'near',
  },
  argTypes: {
    role: { control: 'select', options: roles },
    pose: { control: 'select', options: poses },
    cover: { control: 'inline-radio', options: covers },
    heading: { control: 'inline-radio', options: ways },
    outfit: { control: { type: 'range', min: 1, max: 60, step: 1 } },
    hour: { control: { type: 'range', min: 0, max: 24, step: 0.5 } },
  },
} satisfies Meta<typeof CityPerson>;
export default meta;
type Story = StoryObj<typeof meta>;

export const TahoVendor: Story = { name: 'Taho vendor' };
export const OfficeWorker: Story = {
  name: 'Office worker',
  args: { role: 'office', cover: 'umbrella' },
};
export const TrafficEnforcer: Story = {
  name: 'Traffic enforcer',
  args: { role: 'enforcer', pose: 'halt' },
};
export const FiestaDancer: Story = {
  name: 'Fiesta dancer',
  args: { role: 'dancer', pose: 'cheer' },
};
export const Cyclist: Story = {
  args: { role: 'cyclist', pose: 'ride', heading: 'right' },
};
export const StrayDog: Story = {
  name: 'Stray dog',
  parameters: { controls: { disable: true } },
  render: () => <CityDog coat={3} hour={10} />,
};
