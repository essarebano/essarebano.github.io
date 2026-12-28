import type { Meta, StoryObj } from '@storybook/react-vite';
import { times } from './office';
import { OfficeScreen, screens } from './office-screens';

const meta = {
  title: 'Office/Screens and panels',
  tags: ['!autodocs'],
  component: OfficeScreen,
  args: { screen: 'login', time: 'day' },
  argTypes: {
    screen: { control: 'select', options: screens },
    time: { control: 'inline-radio', options: times },
  },
} satisfies Meta<typeof OfficeScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Login: Story = {};
export const LoginAtNight: Story = {
  name: 'Login at night',
  args: { time: 'night' },
};
export const Startup: Story = { args: { screen: 'startup' } };
export const Buttons: Story = { args: { screen: 'buttons' } };
export const Tips: Story = { args: { screen: 'tips' } };
export const RoomSettings: Story = {
  name: 'Room settings',
  args: { screen: 'settings' },
};
export const Cabinet: Story = { args: { screen: 'cabinet' } };
export const RacePanel: Story = {
  name: 'Race panel',
  args: { screen: 'race' },
};
