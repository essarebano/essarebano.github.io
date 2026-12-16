import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { WindowTitle } from './WindowTitle';
const meta = {
  title: 'Desktop/WindowTitle',
  component: WindowTitle,
  args: {
    title: 'Terminal',
    active: true,
    move: { onClick: fn() },
    maximize: fn(),
    minimize: fn(),
    close: fn(),
  },
  argTypes: { move: { table: { disable: true } } },
} satisfies Meta<typeof WindowTitle>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Active: Story = {};
export const Inactive: Story = { args: { active: false } };
export const Maximized: Story = { args: { maximized: true } };
export const Compact: Story = {
  args: {
    title: 'Project explorer',
    move: undefined,
    minimize: undefined,
    maximize: undefined,
  },
};
export const Keyboard: Story = {
  play: async ({ canvas }) =>
    canvas.getByRole('button', { name: 'Maximize Terminal' }).focus(),
};
