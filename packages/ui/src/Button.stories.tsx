import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';

const meta = {
  component: Button,
  title: 'Controls/Button',
  args: { children: 'Save' },
  argTypes: {
    tone: { control: 'select', options: ['neutral', 'primary', 'danger'] },
  },
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Primary: Story = { args: { tone: 'primary' } };
export const Neutral: Story = { args: { children: 'Cancel' } };
export const Danger: Story = {
  args: { children: 'Reset guest files', tone: 'danger' },
};
export const Disabled: Story = { args: { disabled: true } };
