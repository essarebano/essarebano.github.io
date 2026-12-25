import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Menu, MenuOptions } from './Menu';
const meta = {
  title: 'Desktop/Menu',
  parameters: {
    docs: {
      description: {
        component:
          'A button that opens a short list of links or actions. Tab moves through the list and Escape closes it. Add MenuOptions for one choice from a few. For a setting in a form, use FieldRow with a select.',
      },
    },
  },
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
export const WindowActions: StoryObj<typeof meta> = { name: 'Window actions' };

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
