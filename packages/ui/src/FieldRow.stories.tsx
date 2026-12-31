import type { Meta, StoryObj } from '@storybook/react-vite';
import { FieldRow } from './FieldRow';
const meta = {
  component: FieldRow,
  title: 'Controls/FieldRow',
  parameters: {
    docs: {
      description: {
        component:
          'One visible label beside one native control, such as a checkbox or a select. Use it for settings, so that the label is also what a screen reader says. Do not put two controls in one row.',
      },
    },
  },
  argTypes: { children: { control: false } },
} satisfies Meta<typeof FieldRow>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Checkbox: Story = {
  args: { label: 'Reduce motion', children: <input type="checkbox" /> },
};
export const Select: Story = {
  args: {
    label: 'Layout',
    children: (
      <select>
        <option>Floating</option>
        <option>Tiled</option>
      </select>
    ),
  },
};
