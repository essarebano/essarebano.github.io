import { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';

const meta = {
  component: Button,
  title: 'Controls/Button',
  parameters: {
    docs: {
      description: {
        component:
          'A native button for an action on the current screen. Use primary for the one main action, neutral for the rest and danger only when something will be lost. To go to another page, use a link instead.',
      },
    },
  },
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
  args: { children: 'Discard changes', tone: 'danger' },
};
export const Disabled: Story = { args: { disabled: true } };

function ResetExample() {
  const [status, setStatus] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Button tone="danger" onClick={() => dialog.current?.showModal()}>
        Reset this desktop…
      </Button>
      <p role="status">{status}</p>
      <dialog ref={dialog} aria-labelledby="reset-example">
        <h2 id="reset-example">Reset this desktop?</h2>
        <p>You can’t undo this.</p>
        <div className="flex gap-2">
          <Button onClick={() => dialog.current?.close()}>Cancel</Button>
          <Button
            tone="danger"
            onClick={() => {
              dialog.current?.close();
              setStatus('Desktop reset.');
            }}
          >
            Reset
          </Button>
        </div>
      </dialog>
    </>
  );
}
/** A native dialog asks before anything is lost, with the safe choice first. This example never touches storage. */
export const Confirmation: Story = { render: () => <ResetExample /> };
