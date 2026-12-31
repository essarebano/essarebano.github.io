import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState } from 'react';
import { CommandLine } from '../terminal/CommandLine';
import type { Entry } from '../terminal/Output';
import { parse } from '../terminal/request';
import { ProjectActions } from '../terminal/TerminalActions';
import { Masthead, Shortcuts, TerminalStatus } from '../terminal/TerminalBars';
import { Transcript } from '../terminal/Transcript';
import { useStill } from './Stage';
import { TerminalPane } from './terminal';

const meta = {
  title: 'Terminal/Prompt and controls',
  tags: ['!autodocs'],
  // Their tables are at the end of the page.
  component: CommandLine,
  subcomponents: {
    Transcript,
    Shortcuts,
    TerminalStatus,
    ProjectActions,
    Masthead,
  },
  parameters: { controls: { disable: true } },
} satisfies Meta;
export default meta;
type Story = StoryObj;

function Line({
  start,
  ghost = '',
  options = [],
  demo = false,
}: {
  start: string;
  /** What the prompt suggests after the starting text */
  ghost?: string;
  /** What Tab offers for the starting text */
  options?: string[];
  demo?: boolean;
}) {
  const [input, setInput] = useState(start);
  const [last, setLast] = useState('nothing yet');
  const asOpened = input === start;
  return (
    <TerminalPane theme="dracula">
      <CommandLine
        prompt={{
          input,
          ghost: asOpened ? ghost : '',
          menu:
            asOpened && options.length
              ? { lines: options, labels: options, shared: start, index: 0 }
              : null,
          edit: setInput,
          inputRef: useRef(null),
          runRef: useRef(null),
          fieldRef: useRef(null),
        }}
        cwd="/portfolio"
        user="guest"
        known={parse(input) !== null}
        demo={demo}
        run={(line) => setLast(line || 'an empty line')}
        handleKeys={() => {}}
      />
      <p role="status">Last: {last}</p>
    </TerminalPane>
  );
}
export const Suggestion: Story = {
  render: () => <Line start="pro" ghost="jects" />,
};
export const Completions: Story = {
  render: () => (
    <Line start="theme " options={['theme dracula', 'theme nord']} />
  ),
};
export const LongLine: Story = {
  name: 'Long line',
  render: () => (
    <Line start="What did you build with React and TypeScript, how did you test it, and which part of it was the hardest to get right for everyone?" />
  ),
};
export const Example: Story = {
  name: 'Project example',
  render: () => <Line start="cat /portfolio/Projects/PortfolioOS.txt" demo />,
};

const line = { cwd: '/portfolio', user: 'guest' };
const entries: Entry[] = [
  { id: 1, submitted: 'echo hello', command: 'echo', output: 'hello' },
  {
    id: 2,
    submitted: 'cat nothing.txt',
    command: 'cat',
    output: 'cat: no such file',
    error: true,
  },
  { id: 3, submitted: 'art snail', command: 'art', arg: 'snail' },
].map((entry, i) => ({ ...line, at: '10:0' + i, ...entry }));
export const Lines: Story = {
  name: 'Transcript',
  render: () => (
    <TerminalPane theme="dracula">
      <Transcript
        entries={entries}
        theme="dracula"
        play={!useStill()}
        controls={false}
      />
    </TerminalPane>
  ),
};

function Pressable() {
  const [last, setLast] = useState('nothing yet');
  return (
    <TerminalPane theme="dracula">
      <Shortcuts
        run={setLast}
        complete={() => setLast('Tab')}
        browse={(step) => setLast(step < 0 ? 'back' : 'forward')}
      />
      <p role="status">Last: {last}</p>
    </TerminalPane>
  );
}
export const Commands: Story = { render: () => <Pressable /> };

export const Status: Story = {
  name: 'Status bar',
  render: () => (
    <TerminalPane theme="dracula">
      <TerminalStatus cwd="/portfolio/Projects" home="/portfolio" />
    </TerminalPane>
  ),
};

function AfterExample({ inDesktop }: { inDesktop: boolean }) {
  const [last, setLast] = useState('nothing yet');
  return (
    <TerminalPane theme="dracula">
      {[true, false].map((waiting) => (
        <ProjectActions
          key={String(waiting)}
          waiting={waiting}
          read={!waiting}
          run={setLast}
          onTrace={inDesktop ? () => setLast('the diagram') : undefined}
          onProject={inDesktop ? () => setLast('the project') : undefined}
        />
      ))}
      <p role="status">Last: {last}</p>
    </TerminalPane>
  );
}
export const NextSteps: Story = {
  name: 'After the project example',
  render: () => <AfterExample inDesktop />,
};
export const NextPages: Story = {
  name: 'After the project example, on its own page',
  render: () => <AfterExample inDesktop={false} />,
};

export const Header: Story = {
  render: () => (
    <TerminalPane theme="dracula">
      <Masthead />
    </TerminalPane>
  ),
};
