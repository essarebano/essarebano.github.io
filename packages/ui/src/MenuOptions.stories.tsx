import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';
import { Menu, MenuOptions } from './Menu';
const meta = {
  title: 'Desktop/MenuOptions',
  parameters: {
    docs: {
      description: {
        component:
          'One choice from a few, inside a Menu. Each option is a toggle button. The tick and aria-pressed mark the current one, and a press closes the menu. For a setting in a form, use FieldRow with a select.',
      },
    },
  },
  component: MenuOptions,
  args: {
    label: 'Appearance',
    value: 'auto',
    options: [
      ['auto', 'Auto'],
      ['light', 'Light'],
      ['dark', 'Dark'],
    ],
    onChange: fn(),
  },
} satisfies Meta<typeof MenuOptions>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The options on their own, to show every state at once. */
export const Options: Story = {
  decorators: [
    (Story) => (
      <div className="menu-panel" style={{ position: 'static' }}>
        <Story />
      </div>
    ),
  ],
};

function InMenu() {
  const [theme, setTheme] = useState('auto');
  const [layout, setLayout] = useState('floating');
  return (
    <Menu label="View">
      <MenuOptions
        label="Appearance"
        value={theme}
        options={[
          ['auto', 'Auto'],
          ['light', 'Light'],
          ['dark', 'Dark'],
        ]}
        onChange={setTheme}
      />
      <MenuOptions
        label="Windows"
        value={layout}
        options={[
          ['floating', 'Floating'],
          ['tiled', 'Tiled'],
        ]}
        onChange={setLayout}
      />
    </Menu>
  );
}
/** The View menu of the desktop has two groups. */
export const InAMenu: Story = {
  name: 'In a menu',
  render: () => <InMenu />,
};
