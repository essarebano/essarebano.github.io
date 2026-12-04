import {
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from 'react';
import { FileError } from '@portfolio/filesystem';
import { guestFiles } from './adapters/guest-files';
import { version } from '../../../package.json';
import './App.css';

const github = 'https://github.com/essarebano';

const glyphs = [
  ['#######', '##     ', '##     ', '###### ', '##     ', '##     ', '#######'],
  ['       ', '       ', ' ##### ', '##     ', ' ##### ', '     ##', '###### '],
  ['       ', '       ', ' ##### ', '##     ', ' ##### ', '     ##', '###### '],
  ['       ', '       ', ' ##### ', '     ##', ' ######', '##   ##', ' ######'],
];
const banner = glyphs[0]
  .map((_, row) => glyphs.map((glyph) => glyph[row]).join('  '))
  .join('\n');

const commands = {
  help: 'List available commands',
  whoami: 'Meet Essa',
  projects: 'Browse project notes',
  skills: 'Read the skills summary',
  experience: 'Read the work history',
  github: 'Find Essa on GitHub',
  banner: 'Show the welcome banner',
  clear: 'Clear the terminal',
  ls: 'List a virtual directory (ls [path])',
  cat: 'Read a virtual file (cat path)',
};

const commandNames = Object.keys(commands) as Array<keyof typeof commands>;

interface Entry {
  id: number;
  submitted: string;
  command: string;
  output?: string;
  error?: boolean;
}

async function readVirtualFile(command: 'ls' | 'cat', path: string) {
  if ((command === 'cat' && !path) || path.startsWith('-')) {
    return {
      output: 'Usage: ' + (command === 'ls' ? 'ls [path]' : 'cat path'),
      error: true,
    };
  }
  try {
    if (command === 'cat')
      return { output: (await guestFiles.readText(path)).text };
    const entries = await guestFiles.list(path || undefined);
    return {
      output:
        entries
          .map(({ name, kind }) => (kind === 'directory' ? name + '/' : name))
          .join('\n') || '(empty directory)',
    };
  } catch (error) {
    return {
      output:
        error instanceof FileError
          ? error.message
          : 'Could not read the virtual filesystem.',
      error: true,
    };
  }
}

function Prompt() {
  return (
    <span className="prompt" aria-hidden="true">
      <span className="prompt-name">guest@essa</span>{' '}
      <span className="prompt-path">~</span>{' '}
      <span className="prompt-symbol">%</span>
    </span>
  );
}

function Banner() {
  return (
    <div className="session-banner">
      <pre className="ascii" aria-hidden="true">
        {banner}
      </pre>
      <div className="banner-caption">
        <strong>Welcome to my terminal.</strong>
        <span className="release">
          <span className="sr-only">Portfolio version </span>v{version}
        </span>
      </div>
      <p className="intro">I’m Essa Rebano, a front-end engineer.</p>
    </div>
  );
}

function CommandOutput({ entry }: { entry: Entry }) {
  switch (entry.command) {
    case 'ls':
    case 'cat':
      return entry.error ? (
        <p className="error">{entry.output}</p>
      ) : (
        <pre className="file-output">{entry.output ?? 'Reading…'}</pre>
      );
    case 'help':
      return (
        <dl className="help-output">
          {commandNames.map((command) => (
            <div key={command}>
              <dt>{command}</dt>
              <dd>{commands[command]}</dd>
            </div>
          ))}
        </dl>
      );
    case 'whoami':
      return <p>Essa Rebano · Front-end engineer</p>;
    case 'projects':
      return (
        <p>
          Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do
          eiusmod tempor incididunt ut labore et dolore magna aliqua.
        </p>
      );
    case 'skills':
      return (
        <p>
          Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris
          nisi ut aliquip ex ea commodo consequat.
        </p>
      );
    case 'experience':
      return (
        <p>
          Duis aute irure dolor in reprehenderit in voluptate velit esse cillum
          dolore eu fugiat nulla pariatur.
        </p>
      );
    case 'github':
      return (
        <p>
          <a href={github}>github.com/essarebano</a>
        </p>
      );
    case 'banner':
      return <Banner />;
    default:
      return (
        <p className="error">
          Command not found. Type <code>help</code> to see what’s available.
        </p>
      );
  }
}

interface CommandHistory {
  read: () => string[];
  write: (entries: string[]) => void;
  limit: number;
}

export default function App({
  embedded = false,
  historyStore,
}: {
  embedded?: boolean;
  historyStore?: CommandHistory;
} = {}) {
  const Container = embedded ? 'div' : 'main';
  const [input, setInput] = useState('');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [welcome, setWelcome] = useState(true);
  const [history, setHistory] = useState(() => historyStore?.read() ?? []);
  const [historyIndex, setHistoryIndex] = useState(history.length);
  const [draft, setDraft] = useState('');
  const memoryOnly = useSyncExternalStore(
    guestFiles.subscribeToStorage,
    guestFiles.isMemoryOnly,
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const terminalRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);

  useLayoutEffect(() => {
    if (!embedded && window.matchMedia('(pointer: fine)').matches) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [embedded]);

  useLayoutEffect(() => {
    const terminal = terminalRef.current;
    if (terminal) terminal.scrollTop = terminal.scrollHeight;
  }, [entries]);

  function runCommand(value: string) {
    const line = value.trimStart();
    if (!line) return;

    const name = line.split(/\s/, 1)[0].toLowerCase();
    const filesystemCommand = name === 'ls' || name === 'cat';
    const submitted = filesystemCommand ? line : line.trimEnd();
    const command = filesystemCommand ? name : submitted.toLowerCase();
    setInput('');
    setDraft('');
    const nextHistory = [...history, submitted];
    const retained = historyStore
      ? nextHistory.slice(-historyStore.limit)
      : nextHistory;
    historyStore?.write(retained);
    setHistory(retained);
    setHistoryIndex(retained.length);

    if (command === 'clear') {
      setWelcome(false);
      setEntries([]);
      return;
    }

    const entry = { id: nextId.current++, submitted, command };
    setEntries((current) => [...current, entry]);
    if (command === 'ls' || command === 'cat') {
      const path = submitted.slice(name.length).trimStart();
      void readVirtualFile(command, path).then(({ output, error }) => {
        setEntries((current) =>
          current.map((item) =>
            item.id === entry.id ? { ...item, output, error } : item,
          ),
        );
      });
    }
  }

  function handleKeys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;

    if (event.key === 'Tab' && !event.shiftKey) {
      const prefix = input.trim().toLowerCase();
      if (!prefix || Object.hasOwn(commands, prefix)) return;

      const matches = commandNames.filter((command) =>
        command.startsWith(prefix),
      );
      if (matches.length === 1) {
        event.preventDefault();
        setInput(matches[0]);
      }
    }

    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      if (!history.length) return;

      event.preventDefault();
      const step = event.key === 'ArrowUp' ? -1 : 1;
      const nextIndex = Math.min(
        history.length,
        Math.max(0, historyIndex + step),
      );
      if (nextIndex === historyIndex) return;
      if (historyIndex === history.length) setDraft(input);
      setHistoryIndex(nextIndex);
      setInput(nextIndex === history.length ? draft : history[nextIndex]);
    }
  }

  function runShortcut(command: keyof typeof commands) {
    runCommand(command);
    inputRef.current?.focus();
  }

  return (
    <Container className={embedded ? 'embedded-terminal' : 'layout'}>
      {!embedded && (
        <header className="masthead">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              &gt;_
            </span>
            <span>
              essa<span className="brand-suffix"> / portfolio</span>
            </span>
          </div>
          <a className="profile-link" href={github}>
            GitHub
          </a>
        </header>
      )}

      <section className="window" aria-label="Essa’s portfolio terminal">
        {!embedded && (
          <div className="window-bar">
            <div className="window-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            <span className="window-title">
              ~/portfolio <span>— zsh</span>
            </span>
          </div>
        )}

        <div className="workspace">
          <div className="terminal" ref={terminalRef}>
            {welcome && (
              <div className="welcome">
                <div className="echo" aria-hidden="true">
                  <Prompt /> <span>banner</span>
                </div>
                <h1 className="sr-only">Essa</h1>
                <Banner />
                <p className="hint">
                  Type{' '}
                  <button type="button" onClick={() => runShortcut('help')}>
                    help
                  </button>{' '}
                  to explore the commands.
                </p>
              </div>
            )}

            {memoryOnly && (
              <p role="status" className="error">
                Guest file storage is unavailable. File changes last for this
                session only.
              </p>
            )}
            <div className="transcript" role="log" aria-label="Command output">
              {entries.map((entry) => (
                <div className="entry" key={entry.id}>
                  <div className="echo">
                    <Prompt /> <span>{entry.submitted}</span>
                  </div>
                  <div className="output">
                    <CommandOutput entry={entry} />
                  </div>
                </div>
              ))}
            </div>

            <form
              className="command-line"
              onSubmit={(event) => {
                event.preventDefault();
                runCommand(input);
              }}
            >
              <label htmlFor="command">
                <Prompt />
                <span className="sr-only">Terminal command</span>
              </label>
              <div className="command-field">
                <input
                  ref={inputRef}
                  id="command"
                  name="command"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  maxLength={160}
                  placeholder="Type a command"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={handleKeys}
                />
              </div>
              <button type="submit" className="run-button">
                Run<span aria-hidden="true"> ↵</span>
              </button>
            </form>
          </div>

          <aside className="sidebar" aria-labelledby="commands-heading">
            <h2 id="commands-heading">Commands</h2>
            <ul>
              {commandNames.map((command) => (
                <li key={command}>
                  <button type="button" onClick={() => runShortcut(command)}>
                    <code>{command}</code>
                    <span>{commands[command]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        </div>

        <footer className="status-bar">
          <span className="status-path">~/portfolio</span>
          <div className="keyboard-hints">
            <span>
              <kbd>↑</kbd> <kbd>↓</kbd> history
            </span>
            <span>
              <kbd>Tab</kbd> complete
            </span>
            <span>
              <kbd>Enter</kbd> run
            </span>
          </div>
        </footer>
      </section>
    </Container>
  );
}
