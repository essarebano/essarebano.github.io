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
    // A native button takes many more. These are the ones the site uses.
    children: { description: 'The text. Say what the button does.' },
    type: {
      control: 'inline-radio',
      options: ['button', 'submit'],
      description: 'Set submit on the button that sends a form.',
      table: { defaultValue: { summary: 'button' } },
    },
    disabled: {
      control: 'boolean',
      description: 'For an action that is not possible now. It loses focus.',
    },
    'aria-disabled': {
      control: 'boolean',
      description:
        'For an action that is already running. The button keeps focus, and its handler has to ignore the press.',
    },
    'aria-pressed': {
      control: 'boolean',
      description:
        'Marks the current choice in a row of buttons. The app that uses it draws the mark, as File explorer does.',
    },
    onClick: { control: false, description: 'Runs on a press.' },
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

function SubmitExample() {
  const [status, setStatus] = useState('');
  const saving = status === 'Saving…';
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (saving) return;
        setStatus('Saving…');
        setTimeout(() => setStatus('Saved.'), 1500);
      }}
    >
      <label className="flex flex-wrap items-center gap-2">
        File name
        <input className="min-h-11" defaultValue="Untitled.txt" />
        <Button tone="primary" type="submit" aria-disabled={saving}>
          Save
        </Button>
      </label>
      <p role="status">{status}</p>
    </form>
  );
}
/** Enter in the field sends the form too. While it saves, aria-disabled keeps the focus on the button. This example saves nothing. */
export const Submit: Story = { render: () => <SubmitExample /> };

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
