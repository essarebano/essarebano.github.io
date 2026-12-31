import type { Meta, StoryObj } from '@storybook/react-vite';
import { PauseButton } from '../terminal/Motion';
import {
  CommandOutput,
  Highlight,
  Prompt,
  type Entry,
} from '../terminal/Output';
import { themeNames, themes, type Theme } from '../terminal/themes';
import { useStill } from './Stage';
import { TerminalPane } from './terminal';
import { useState } from 'react';

// What each command prints. The words about a person are samples.
const outputs = {
  help: {},
  projects: {},
  skills: {},
  experience: {},
  resume: {},
  whoami: {},
  contact: {},
  github: {},
  neofetch: { output: 'OS\tPortfolio OS\nShell\tguest\nTheme\tdracula' },
  ls: {
    listing: [
      { name: 'Projects', directory: true },
      { name: 'README.txt', directory: false },
    ],
  },
  cat: { output: 'Sample files for the workshop.' },
  theme: {},
  art: { arg: 'snail' },
  say: { arg: 'Slow is smooth.' },
  exit: {},
  answer: { output: 'You can explore projects, read files and ask questions.' },
  error: { command: 'cat', output: 'cat: no such file', error: true },
} satisfies Record<string, Partial<Entry>>;
type Line = keyof typeof outputs;
const lines = Object.keys(outputs) as Line[];

function CommandLine({ theme, line }: { theme: Theme; line: Line }) {
  const entry: Entry = {
    id: 1,
    submitted: line,
    command: line,
    cwd: '/portfolio',
    user: 'guest',
    at: '10:09',
    ...outputs[line],
  };
  const typed =
    line === 'answer'
      ? 'what can I do here?'
      : [entry.command, entry.arg].filter(Boolean).join(' ');
  return (
    <TerminalPane theme={theme}>
      <div className="echo">
        <Prompt cwd={entry.cwd} user={entry.user} />
        <span className="echo-line">
          <Highlight line={typed} known={line !== 'answer'} />
        </span>
      </div>
      <CommandOutput
        entry={entry}
        play={!useStill()}
        controls={false}
        theme={theme}
      />
    </TerminalPane>
  );
}
const meta = {
  title: 'Terminal/Lines and themes',
  tags: ['!autodocs'],
  component: CommandLine,
  args: { theme: 'dracula', line: 'projects' },
  argTypes: {
    theme: { control: 'inline-radio', options: themeNames },
    line: { control: 'select', options: lines },
  },
} satisfies Meta<typeof CommandLine>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Projects: Story = {};
export const Help: Story = { args: { line: 'help' } };
export const Listing: Story = { args: { line: 'ls' } };
export const Failed: Story = { args: { line: 'error' } };
export const ThemeList: Story = { name: 'Theme list', args: { line: 'theme' } };
export const Goodbye: Story = { args: { line: 'exit' } };
export const EveryTheme: Story = {
  name: 'Every theme',
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="shop-pair">
      {themeNames.map((theme) => (
        <figure key={theme} className="shop-side">
          <figcaption>
            <strong>{theme}</strong>: {themes[theme]}
          </figcaption>
          <CommandLine theme={theme} line="ls" />
        </figure>
      ))}
    </div>
  ),
};
function Pausable() {
  const [paused, setPaused] = useState(false);
  return (
    <TerminalPane theme="dracula">
      <div className="scene shop-pause">
        <p>{paused ? 'The drawing holds still.' : 'The drawing is moving.'}</p>
        <PauseButton
          paused={paused}
          setPaused={setPaused}
          resume="Play"
          name="the drawing"
        />
      </div>
    </TerminalPane>
  );
}
export const PauseControl: Story = {
  name: 'Pause control',
  parameters: { controls: { disable: true } },
  render: () => <Pausable />,
};
