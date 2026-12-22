import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Menu, MenuOptions } from './Menu';
const meta = {
  title: 'Desktop/Menu',
  component: Menu,
  args: {
    label: 'Window',
    children: (
      <>
        <button aria-current="true">Terminal</button>
        <button>Restore Architecture</button>
        <button disabled>Tile windows</button>
      </>
    ),
  },
  argTypes: {
    children: { table: { disable: true } },
    icon: { table: { disable: true } },
  },
} satisfies Meta<typeof Menu>;
export default meta;
export const WindowActions: StoryObj<typeof meta> = {};

function OptionsExample() {
  const [theme, setTheme] = useState('auto');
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
    </Menu>
  );
}
/** Each option is a toggle button. The tick and aria-pressed mark the current one. */
export const Options: StoryObj<typeof meta> = {
  render: () => <OptionsExample />,
};
