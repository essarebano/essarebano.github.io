import { Icon, iconNames } from './Icon';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Shortcut } from './Shortcut';
const meta = {
  component: Shortcut,
  title: 'Desktop/Shortcut',
  parameters: {
    docs: {
      description: {
        component:
          'Opens or switches to an app. Leave out action for the large launcher icon. Set action in the taskbar, where the mark below the icon shows whether the app is running or minimized. For any other action, use Button.',
      },
    },
  },
  args: { label: 'Terminal', icon: 'terminal' },
  argTypes: {
    icon: {
      options: iconNames,
      control: 'select',
      mapping: Object.fromEntries(
        iconNames.map((name) => [name, <Icon key={name} name={name} />]),
      ),
    },
    // A native button takes many more. These are the ones the site uses.
    'aria-current': {
      control: 'boolean',
      description: 'Marks the app in front, in the taskbar.',
    },
    onClick: { control: false, description: 'Opens or switches to the app.' },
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
        label="Projects"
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
