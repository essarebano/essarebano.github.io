import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppNotice } from './AppNotice';
import { Button } from './Button';
const meta = {
  title: 'Desktop/AppNotice',
  component: AppNotice,
  args: {
    title: 'Architecture couldn’t open.',
    urgent: true,
    children: (
      <>
        <p>Reloading closes all windows.</p>
        <Button>Reload desktop</Button>
      </>
    ),
  },
  argTypes: { children: { table: { disable: true } } },
} satisfies Meta<typeof AppNotice>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Failed: Story = {};
export const Empty: Story = {
  args: {
    urgent: false,
    title: 'Empty directory',
    children: 'Use cd .. to return to the parent directory.',
  },
};
export const StorageUnavailable: Story = {
  args: {
    urgent: false,
    title: 'Storage unavailable',
    children: 'Changes last for this session only.',
  },
};
