import { Icon, iconNames } from './Icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Shortcut } from './Shortcut';
const meta = {
  component: Shortcut,
  title: 'Desktop/Shortcut',
  args: { label: 'Terminal', icon: 'terminal' },
  argTypes: {
    icon: {
      options: iconNames,
      control: 'select',
      mapping: Object.fromEntries(
        iconNames.map((name) => [name, <Icon key={name} name={name} />]),
      ),
    },
  },
} satisfies Meta<typeof Shortcut>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Launcher: Story = {};
export const Active: Story = {
  args: { action: 'Minimize', 'aria-current': true },
};
export const Minimized: Story = { args: { action: 'Restore' } };

export const Running: Story = { args: { action: 'Focus' } };
export const Closed: Story = { args: { action: 'Open' } };
export const Switcher: Story = {
  render: () => (
    <div className="flex flex-wrap gap-1">
      <Shortcut
        label="Terminal"
        icon={<Icon name="terminal" />}
        action="Minimize"
        aria-current
      />
      <Shortcut
        label="Project explorer"
        icon={<Icon name="projects" />}
        action="Focus"
      />
      <Shortcut
        label="Architecture"
        icon={<Icon name="architecture" />}
        action="Restore"
      />
      <Shortcut
        label="Settings"
        icon={<Icon name="settings" />}
        action="Open"
      />
    </div>
  ),
};
