import { TerminalActions } from './terminal/TerminalActions';
import {
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from 'react';
import { fileCommand, home, type FileResult } from './terminal/files';
import { intent, professional, type Mood } from './terminal/dialogue';
import { useCompanion } from './terminal/useCompanion';
import { commands } from '@portfolio/shell';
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

const commandNames = Object.keys(commands) as Array<keyof typeof commands>;

interface Entry {
  id: number;
  submitted: string;
  command: string;
  output?: string;
  error?: boolean;
  mood?: Mood;
  portrait?: boolean;
  discovery?: FileResult['discovery'];
  cwd?: string;
}

function Prompt({ cwd = home }: { cwd?: string }) {
  const label = cwd === home ? '~' : cwd.split('/').at(-1) || '/';
  return (
    <span className="prompt" aria-hidden="true">
      <span className="prompt-name">guest@essa</span>{' '}
      <span className="prompt-path" title={cwd}>
        {label}
      </span>{' '}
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

function CommandOutput({ entry, partial }: { entry: Entry; partial?: string }) {
  switch (entry.command) {
    case 'answer':
      return (
        <div className="terminal-answer">
          {entry.portrait && (
            <pre className="file-output" aria-hidden="true">
              {[
                '   (o)___(o)',
                '  /  ^   ^  \\',
                '=-| (o)w(o) |-=',
                '   \\_______/',
              ].join('\n')}
            </pre>
          )}
          {entry.mood && <strong>Dedenne · {entry.mood} </strong>}
          {partial === undefined ? (
            entry.output
          ) : (
            <>
              <span aria-hidden="true">{partial}</span>
              <span className="sr-only">{entry.output}</span>
            </>
          )}
        </div>
      );
    case 'cd':
    case 'pwd':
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
      return (
        <p>
          {__PORTFOLIO__.name} · {__PORTFOLIO__.Role}
        </p>
      );
    case 'projects':
      return (
        <p>
          {__PORTFOLIO__.Project} · {__PORTFOLIO__['Case study']}{' '}
          /projects/portfolio-os/
        </p>
      );
    case 'skills':
      return <p>{__PORTFOLIO__.Skills} /about/</p>;
    case 'experience':
      return <p>{__PORTFOLIO__.Experience} /experience/</p>;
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
  active = true,
  reduced = false,
  historyStore,
}: {
  embedded?: boolean;
  active?: boolean;
  reduced?: boolean;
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
  const companion = useCompanion(active, reduced);
  const { progress, enabled, speech } = companion;
  const [cwd, setCwd] = useState(home);
  const directory = useRef(home);
  const files = useRef(Promise.resolve());
  const generation = useRef(0);
  const last = entries.at(-1);
  useLayoutEffect(
    () => () => {
      generation.current++;
    },
    [],
  );
  function add(entry: Entry) {
    setEntries((current) => [...current.slice(-99), entry]);
  }
  function forget() {
    if (!companion.forget()) return;
    generation.current++;
    setEntries([]);
    setWelcome(true);
    setInput('');
    const saved = historyStore?.read() ?? [];
    setHistory(saved);
    setHistoryIndex(saved.length);
    setDraft('');
    inputRef.current?.focus();
  }
  function openCompanion() {
    const hello = companion.open();
    if (hello)
      add({
        id: nextId.current++,
        submitted: 'Open Dedenne',
        command: 'answer',
        output: hello.text,
        mood: hello.mood,
      });
    inputRef.current?.focus();
  }

  useLayoutEffect(() => {
    if (!embedded && window.matchMedia('(pointer: fine)').matches) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [embedded]);

  useLayoutEffect(() => {
    const terminal = terminalRef.current;
    if (!terminal || !active) return;
    terminal.scrollTop = terminal.scrollHeight;
    // Narrow windows scroll the host pane instead of the transcript.
    if (
      embedded &&
      entries.length &&
      terminal.scrollHeight <= terminal.clientHeight
    ) {
      inputRef.current?.form?.scrollIntoView({ block: 'nearest' });
    }
  }, [entries, speech.partial, enabled, embedded, active]);

  function runCommand(value: string) {
    const line = value.trimStart();
    if (!line) return;

    speech.stop();
    const match = /^(ls|cat|cd)(?:\s|$)/i.exec(line);
    const submitted = match ? line : line.trimEnd();
    const mapped = match ? null : intent(submitted);
    const request = mapped ?? submitted;
    const name = request.split(/\s/, 1)[0].toLowerCase();
    const file =
      name === 'ls' ||
      name === 'cat' ||
      name === 'cd' ||
      request.toLowerCase() === 'pwd';
    const command = file ? name : request.toLowerCase();
    companion.begin(submitted, Object.hasOwn(commands, command));
    setInput('');
    setDraft('');
    const limit = historyStore?.limit ?? 100;
    const retained = [...history, submitted].slice(-limit);
    // Keep natural language out of durable shell history, including later writes.
    if (historyStore && !mapped && Object.hasOwn(commands, command)) {
      historyStore.write([...historyStore.read(), submitted].slice(-limit));
    }
    setHistory(retained);
    setHistoryIndex(retained.length);
    if (command === 'clear') {
      generation.current++;
      setWelcome(false);
      setEntries([]);
      return;
    }
    const id = nextId.current++;
    const entry = { id, submitted, command, cwd };
    if (file) {
      add(entry);
      const token = generation.current;
      const soundToken = speech.revision.current;
      const arg = request.slice(name.length).trimStart();
      // Resolve relative paths in submission order even during rapid input.
      files.current = files.current.then(async () => {
        if (token !== generation.current) return;
        const from = directory.current;
        const result = await fileCommand(
          command,
          arg,
          from,
          companion.saved.current?.count ?? null,
        );
        if (token !== generation.current) return;
        if (result.directory) {
          directory.current = result.directory;
          setCwd(result.directory);
        }
        companion.discover(
          result,
          id,
          id === nextId.current - 1 && soundToken === speech.revision.current,
        );
        setEntries((items) =>
          items.map((item) =>
            item.id === id ? { ...item, ...result, cwd: from } : item,
          ),
        );
      });
      return;
    }
    if (!Object.hasOwn(commands, command)) {
      const reply = companion.talk(submitted, id);
      const output = reply?.text ?? professional(submitted);
      if (output) {
        add({
          ...entry,
          command: 'answer',
          output,
          mood: reply?.mood,
          portrait: reply?.portrait,
        });
        return;
      }
    }
    add(
      Object.hasOwn(commands, command)
        ? entry
        : { ...entry, command: 'unknown' },
    );
  }

  function handleKeys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;

    if (speech.isPlaying() || (enabled && progress?.pending && event.ctrlKey)) {
      const cancel =
        event.ctrlKey &&
        event.key.toLowerCase() === 'c' &&
        event.currentTarget.selectionStart ===
          event.currentTarget.selectionEnd &&
        !window.getSelection()?.toString();
      if (
        cancel ||
        event.key === 'Escape' ||
        (!input && (event.key === 'Enter' || event.key === ' '))
      ) {
        event.preventDefault();
        if (cancel) companion.cancelOffer();
        if (cancel && speech.partial) {
          const part = speech.partial;
          setEntries((items) =>
            items.map((item) =>
              item.id === part.id
                ? { ...item, output: part.text + ' ^C' }
                : item,
            ),
          );
        }
        speech.stop();
        return;
      }
    }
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

  function runShortcut(command: string) {
    runCommand(command);
    inputRef.current?.focus();
  }

  return (
    <Container className={embedded ? 'embedded-terminal' : 'layout'}>
      {!embedded && (
        <header className="masthead">
          <h1 className="brand">
            <span className="brand-mark" aria-hidden="true">
              &gt;_
            </span>
            <span>
              essa<span className="brand-suffix"> / portfolio</span>
            </span>
          </h1>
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
                <Banner />
                <p className="hint">
                  Type{' '}
                  <button type="button" onClick={() => runShortcut('help')}>
                    help
                  </button>{' '}
                  to see commands, or ask a question.
                </p>
                <div className="terminal-choices">
                  <button
                    type="button"
                    onClick={() => runShortcut('Browse projects')}
                  >
                    Browse projects
                  </button>
                  <button
                    type="button"
                    onClick={() => runShortcut('What is this built with?')}
                  >
                    Show tech stack
                  </button>
                </div>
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
                    <Prompt cwd={entry.cwd} /> <span>{entry.submitted}</span>
                  </div>
                  <div className="output">
                    <CommandOutput
                      entry={entry}
                      partial={
                        speech.partial?.id === entry.id
                          ? speech.partial.text
                          : undefined
                      }
                    />
                  </div>
                </div>
              ))}
            </div>

            <TerminalActions
              companion={companion}
              discovery={last?.discovery}
              runShortcut={runShortcut}
              openCompanion={openCompanion}
              forget={forget}
            />
            <form
              className="command-line"
              onSubmit={(event) => {
                event.preventDefault();
                runCommand(input);
              }}
            >
              <label htmlFor="command">
                <Prompt cwd={cwd} />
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
                  placeholder="Ask or type a command"
                  value={input}
                  onChange={(event) => {
                    speech.stop();
                    setInput(event.target.value);
                  }}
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
          <span className="status-path" title={cwd}>
            {cwd === home ? '~' : cwd}
          </span>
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
