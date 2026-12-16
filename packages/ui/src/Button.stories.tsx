import { useState } from 'react';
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

function GuestResetExample() {
  const [status, setStatus] = useState('');
  const pending = status === 'Clearing guest files…';
  return (
    <>
      <Button
        tone="danger"
        disabled={pending}
        onClick={async () => {
          if (
            !window.confirm(
              'Delete guest files and discard any open text edits?',
            )
          ) {
            setStatus('Reset canceled.');
            return;
          }
          setStatus('Clearing guest files…');
          await new Promise((resolve) => window.setTimeout(resolve, 800));
          setStatus('Guest files cleared.');
        }}
      >
        Reset guest files
      </Button>
      <p role="status">{status}</p>
    </>
  );
}
/** The browser handles confirmation and Cancel. This example uses a timer and never touches storage. */
export const Confirmation: Story = { render: () => <GuestResetExample /> };
