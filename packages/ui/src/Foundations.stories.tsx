import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { Icon, iconNames } from './Icon';

const row = 'flex flex-wrap items-center gap-4 py-3';
const meta = {
  title: 'Foundations',
  tags: ['!autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Type: Story = {
  render: () => (
    <>
      {[
        ['--lettering-l', '48px', 'Page titles'],
        ['--lettering-m', '32px', 'Section titles'],
        ['--lettering-s', '16px', 'Labels, buttons and menus'],
      ].map(([token, size, use]) => (
        <div key={token} className="py-3">
          <div style={{ font: `var(${token})` }}>{use}</div>
          <code>{token}</code> {size}
        </div>
      ))}
      <p>
        One pixel of these letters is a sixteenth of the size, so only multiples
        of 16px stay sharp.
      </p>
      {[
        ['--type-l', '20px', 'A role under a name'],
        ['--type-m', '16px', 'Everything people read at length'],
        ['--type-s', '14px', 'Hints and status lines'],
        ['--type-xs', '12px', 'Small print beside a drawing'],
      ].map(([token, size, use]) => (
        <div key={token} className="py-2">
          <div style={{ fontSize: `var(${token})` }}>{use}</div>
          <code>{token}</code> {size}
        </div>
      ))}
    </>
  ),
};

export const Spacing: Story = {
  render: () => (
    <>
      {[0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12].map((step) => {
        const token = `--space-${String(step).replace('.', '-')}`;
        return (
          <div key={step} className={row}>
            <code className="w-32">{token}</code>
            <span className="h-4 bg-ink" style={{ width: `var(${token})` }} />
            {step * 4}px
          </div>
        );
      })}
      <p>
        For padding, margins and gaps. The number counts units of 4px. No other
        amounts, or the unit tests fail.
      </p>
    </>
  ),
};

export const SizesAndLines: Story = {
  name: 'Sizes and lines',
  render: () => (
    <>
      {[
        ['--size-s', '24px', 'A small icon or row'],
        ['--size-m', '32px', 'An icon beside a label'],
        ['--size-target', '44px', 'The least a finger can hit'],
        ['--size-l', '48px', 'A header row or a small picture'],
      ].map(([token, size, use]) => (
        <div key={token} className={row}>
          <code className="w-32">{token}</code>
          <span
            className="bg-selected"
            style={{ width: `var(${token})`, height: `var(${token})` }}
          />
          {size}. {use}
        </div>
      ))}
      {[
        ['--line-1', '1px', 'A rule inside a frame'],
        ['--line-2', '2px', 'A border'],
        ['--line-3', '3px', 'The ring around what has the keyboard'],
      ].map(([token, size, use]) => (
        <div key={token} className={row}>
          <code className="w-32">{token}</code>
          <span className="w-32 bg-ink" style={{ height: `var(${token})` }} />
          {size}. {use}
        </div>
      ))}
    </>
  ),
};

export const Frames: Story = {
  render: () => (
    <div className="grid gap-8 max-w-sm">
      {[
        ['A frame', 'var(--border)', 'var(--shadow)', '--border, --shadow'],
        [
          'Picked up',
          'var(--border)',
          'var(--shadow-lifted)',
          '--shadow-lifted',
        ],
        ['A rule inside', 'var(--hairline)', 'none', '--hairline'],
      ].map(([name, border, boxShadow, tokens]) => (
        <div key={name} className="p-4 bg-paper" style={{ border, boxShadow }}>
          <div className="app-label">{name}</div>
          <code>{tokens}</code>
        </div>
      ))}
      <div className={row}>
        <Button tone="primary">Main action</Button>
        <Button>Other action</Button>
      </div>
      <p className="m-0">Each screen has one main action at most.</p>
    </div>
  ),
};

function MotionSample() {
  const [moved, setMoved] = useState(false);
  return (
    <>
      <Button onClick={() => setMoved(!moved)}>Play</Button>
      {[
        ['--motion-fast', '120ms', 'Feedback on a press'],
        ['--motion', '180ms', 'Something changes place'],
        ['--motion-slow', '300ms', 'Something arrives'],
      ].map(([token, time, use]) => (
        <div key={token} className="py-3">
          <div
            className="size-8 bg-selected border-2 border-solid motion-reduce:transition-none"
            style={{
              transition: `translate var(${token}) ease-out`,
              translate: moved ? '12rem' : undefined,
            }}
          />
          <code>{token}</code> {time}. {use}
        </div>
      ))}
      <p>
        With reduced motion, the change happens at once. Windows open, move and
        minimize over 190 to 235ms.
      </p>
    </>
  );
}
export const Motion: Story = { render: () => <MotionSample /> };

export const LogoAndIcons: Story = {
  name: 'Logo and icons',
  render: () => (
    <>
      <div className={row}>
        {[16, 32, 48, 64].map((size) => (
          <img
            key={size}
            src="/favicon.svg"
            alt=""
            width={size}
            height={size}
          />
        ))}
      </div>
      <p>
        The logo and the icons share a 16-pixel grid. Show the logo at 16, 32,
        48 or 64px and the icons at 32 or 64px, so that each pixel stays whole.
      </p>
      <div className={row}>
        {iconNames.map((name) => (
          <span key={name} className="size-16">
            <Icon name={name} />
          </span>
        ))}
      </div>
      <div className={row}>
        {iconNames.map((name) => (
          <span key={name} className="size-8">
            <Icon name={name} />
          </span>
        ))}
      </div>
    </>
  ),
};
