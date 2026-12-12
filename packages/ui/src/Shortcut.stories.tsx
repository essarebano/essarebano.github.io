import { Icon } from './Icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Shortcut } from './Shortcut';
const meta = {
  component: Shortcut,
  title: 'Desktop/Shortcut',
  args: { label: 'Terminal', icon: <Icon name="terminal" /> },
} satisfies Meta<typeof Shortcut>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Launcher: Story = {};
export const Running: Story = {
  args: { action: 'Focus', 'aria-current': true },
};
export const Minimized: Story = { args: { action: 'Restore' } };
