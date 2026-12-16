import type { Meta, StoryObj } from '@storybook/react-vite';
import { Menu } from './Menu';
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
