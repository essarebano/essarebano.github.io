import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { WindowTitle } from './WindowTitle';
const meta = {
  title: 'Desktop/WindowTitle',
  parameters: {
    docs: {
      description: {
        component:
          'The title bar of a window, with its pixel-drawn controls. Leave out an action that is not available, and its button goes away. Phones use the menu bar instead. For the whole window, see Desktop/Window.',
      },
    },
  },
  component: WindowTitle,
  args: {
    title: 'Terminal',
    active: true,
    move: { onClick: fn() },
    maximize: fn(),
    minimize: fn(),
    close: fn(),
  },
  argTypes: { move: { control: false } },
} satisfies Meta<typeof WindowTitle>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Active: Story = {};
export const Inactive: Story = { args: { active: false } };
export const Maximized: Story = { args: { maximized: true } };
/** A tile has its place and size from the layout, so it can only be minimized or closed. */
export const Tiled: Story = { args: { move: undefined, maximize: undefined } };
/** With nothing but Close, for a window that has no other control. */
export const Compact: Story = {
  args: {
    title: 'Projects',
    move: undefined,
    minimize: undefined,
    maximize: undefined,
  },
};
export const Keyboard: Story = {
  play: async ({ canvas }) =>
    canvas.getByRole('button', { name: 'Maximize Terminal' }).focus(),
};
