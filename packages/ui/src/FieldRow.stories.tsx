import type { Meta, StoryObj } from '@storybook/react-vite';
import { FieldRow } from './FieldRow';
const meta = { component: FieldRow, title: 'Controls/FieldRow' } satisfies Meta<
  typeof FieldRow
>;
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
