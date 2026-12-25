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
export const LoginAtNight: Story = { args: { time: 'night' } };
export const Startup: Story = { args: { screen: 'startup' } };
export const Buttons: Story = { args: { screen: 'buttons' } };
export const RoomSettings: Story = { args: { screen: 'settings' } };
export const Cabinet: Story = { args: { screen: 'cabinet' } };
export const RacePanel: Story = { args: { screen: 'race' } };
