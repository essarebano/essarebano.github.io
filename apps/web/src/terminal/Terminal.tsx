import {
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { guestFiles } from '../adapters/guest-files';
import { finePointer } from '../media';
import { portfolio } from '../portfolio/data';
import { demoCommand } from '../portfolio/demo';
import { gameChoices, type Choice } from './chat';
import { CommandLine } from './CommandLine';
import { createConversation } from './conversation';
import { fileCommand, home, isFileCommand, type FileCommand } from './files';
import { useReducedMotion } from './Motion';
import { Banner, isCounting, listed, type Entry } from './Output';
import { printCommand } from './print';
import { durable, parse, phrase } from './request';
import { savedTheme } from './saved';
import { recovery } from './system';
import { ProjectActions, TerminalActions } from './TerminalActions';
import { Masthead, Shortcuts, TerminalStatus } from './TerminalBars';
import { Transcript } from './Transcript';
import { useCompanion } from './useCompanion';
import { usePrompt } from './usePrompt';
import { useScroll } from './useScroll';
import './terminal.css';

const clock = (now: Date) =>
  String(now.getHours()).padStart(2, '0') +
  ':' +
  String(now.getMinutes()).padStart(2, '0');

/** Control and C, unless it copies selected text */
function isCancel(event: KeyboardEvent<HTMLTextAreaElement>) {
  const { selectionStart, selectionEnd } = event.currentTarget;
  return (
    event.ctrlKey &&
    event.key.toLowerCase() === 'c' &&
    selectionStart === selectionEnd &&
    !window.getSelection()?.toString()
  );
}

interface CommandHistory {
  read: () => string[];
  write: (entries: string[]) => void;
  limit: number;
}

export default function Terminal({
  embedded = false,
  active = true,
  reduced = false,
  historyStore,
  demoRequest = 0,
  onProject,
  onTrace,
}: {
  embedded?: boolean;
  active?: boolean;
  reduced?: boolean;
  historyStore?: CommandHistory;
  demoRequest?: number;
  onProject?: () => void;
  onTrace?: () => void;
}) {
  const Container = embedded ? 'div' : 'main';
  const [entries, setEntries] = useState<Entry[]>([]);
  const [welcome, setWelcome] = useState(true);
  const [history, setHistory] = useState(() => historyStore?.read() ?? []);
  const memoryOnly = useSyncExternalStore(
    guestFiles.subscribeToStorage,
    guestFiles.isMemoryOnly,
  );
  const nextId = useRef(0);
  const systemStill = useReducedMotion();
  // The desktop has already weighed the system setting against its own.
  const still = embedded ? reduced : systemStill;
  const companion = useCompanion(active, still);
  const { progress, enabled, speech } = companion;
  const [conversation] = useState(createConversation);
  const [user, setUser] = useState('guest');
  const [theme, setTheme] = useState(savedTheme.read);
  const [cwd, setCwd] = useState(home);
  const directory = useRef(home);
  const names = progress ? [...listed, 'hammy'] : listed;
  const prompt = usePrompt({
    history,
    names,
    demoRequest,
    directory: () => directory.current,
    beforeEdit: speech.stop,
  });
  const { input, inputRef } = prompt;
  const known =
    parse(input.trimStart()) !== null ||
    Boolean(progress && /^\s*hammy\s*$/i.test(input));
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
    if (entry.error) entry.next ??= recovery;
    setEntries((current) => [...current.slice(-99), entry]);
  }
  function clearScreen() {
    speech.stop();
    generation.current++;
    conversation.stopGame();
    setWelcome(false);
    setEntries([]);
  }
  const stamp = () => ({
    cwd,
    user,
    companion: enabled,
    at: clock(new Date()),
  });
  function forget() {
    if (!companion.forget()) return;
    generation.current++;
    conversation.forget();
    setUser('guest');
    setEntries([]);
    setWelcome(true);
    prompt.empty();
    const saved = historyStore?.read() ?? [];
    setHistory(saved);
    focusPrompt();
  }
  function focusPrompt() {
    // On touch this would open the keyboard over the reply.
    if (finePointer.matches) inputRef.current?.focus();
  }
  function openCompanion(next?: Choice[]) {
    const id = nextId.current++;
    conversation.stopGame();
    const hello = companion.open(id);
    if (hello)
      add({
        id,
        submitted: 'Open Hammy',
        command: 'answer',
        output: hello.text,
        mood: hello.mood,
        next,
        ...stamp(),
      });
    focusPrompt();
  }

  useLayoutEffect(() => {
    if (!embedded && !demoRequest && finePointer.matches)
      inputRef.current?.focus({ preventScroll: true });
  }, [embedded, demoRequest]);

  const { terminalRef, onScroll, onClickCapture } = useScroll({
    active,
    embedded,
    started: entries.length > 0 || demoRequest > 0,
    changes: [entries, demoRequest, speech.partial, enabled, prompt.menu],
    inputRef,
    fieldRef: prompt.fieldRef,
  });

  /** Adds a line to the history kept in this browser. */
  function remember(line: string) {
    if (historyStore && line.length <= 160)
      historyStore.write(
        [...historyStore.read(), line].slice(-historyStore.limit),
      );
  }

  function runFile(
    entry: Entry,
    name: FileCommand,
    arg: string,
    typed: boolean,
  ) {
    add(entry);
    const token = generation.current;
    const onRead = companion.trackFile(entry.id);
    // Resolve relative paths in submission order even during rapid input.
    files.current = files.current.then(async () => {
      if (token !== generation.current) return;
      const from = directory.current;
      const result = await fileCommand(
        name,
        arg,
        from,
        companion.getFriendshipCount(),
      );
      // “cat pictures make me happy” is not a path, so keep only what worked.
      if (typed && !result.error) remember(entry.submitted);
      if (token !== generation.current) return;
      if (result.directory) {
        directory.current = result.directory;
        setCwd(result.directory);
      }
      onRead(result);
      setEntries((items) =>
        items.map((item) =>
          item.id === entry.id
            ? {
                ...item,
                ...result,
                cwd: from,
                next: result.error ? recovery : undefined,
              }
            : item,
        ),
      );
    });
  }

  function runCommand(value: string, keepInput = false) {
    let line = value.trimStart();
    if (!line) return;
    if (line.trim() === '!!') line = history.at(-1) ?? line;

    speech.stop();
    prompt.closeMenu();
    if (!keepInput) prompt.empty();
    if (
      progress &&
      !enabled &&
      /^play (?:with )?hammy[!.?]*$/i.test(line.trimEnd())
    ) {
      openCompanion(gameChoices);
      return;
    }
    // Once discovered, calling Hammy by name works like the button.
    if (
      progress &&
      !enabled &&
      /^(?:(?:open|hi|hey|hello) )?hammy[!.?]*$/i.test(line.trimEnd())
    ) {
      openCompanion();
      return;
    }
    // Leaving a game takes priority over leaving the session.
    const leaving =
      conversation.isPlaying() && /^(quit|exit)[.!]*$/i.test(line.trim());
    const typed = leaving ? null : parse(line);
    const call = typed ?? (leaving ? null : phrase(line, portfolio.Skills));
    const submitted =
      typed && isFileCommand(typed.command) ? line : line.trimEnd();
    companion.begin(submitted, call !== null);
    if (!keepInput || submitted === demoCommand) prompt.dropDemo();

    const limit = historyStore?.limit ?? 100;
    const retained = [...history, submitted].slice(-limit);
    // Keep natural language out of durable shell history. File commands join it
    // once they succeed.
    if (typed && durable(typed) && !isFileCommand(typed.command))
      remember(submitted);
    setHistory(retained);
    if (call?.command === 'clear') {
      clearScreen();
      return;
    }
    if (call) conversation.interrupt();
    const id = nextId.current++;
    const entry: Entry = {
      id,
      submitted,
      command: call?.command ?? 'answer',
      ...stamp(),
    };
    if (call && isFileCommand(call.command)) {
      runFile(entry, call.command, call.arg, typed !== null);
      return;
    }
    if (call?.command === 'exit' && enabled) {
      companion.leave();
      add({
        ...entry,
        command: 'note',
        output: 'Hammy stamps off for a nap. You’re back at the prompt.',
      });
      return;
    }
    const host = {
      ...companion,
      found: Boolean(progress),
      names,
      meet: setUser,
    };
    add({
      ...entry,
      ...(!call
        ? conversation.converse(submitted, id, host)
        : call.command === 'play'
          ? conversation.play(call.arg, id, host)
          : printCommand(call, {
              cwd: directory.current,
              user,
              theme,
              recent: retained,
              setTheme,
            })),
    });
  }

  function abandon() {
    const playing = conversation.isPlaying();
    conversation.stopGame();
    companion.cancelOffer();
    if (!input && !playing) return;
    add({
      id: nextId.current++,
      submitted: input + '^C',
      command: 'cancelled',
      ...stamp(),
    });
    prompt.empty();
    prompt.edit('');
  }

  function handleKeys(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Safari ends a composition before the Enter that confirmed it.
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229)
      return;

    if (speech.isPlaying() || (enabled && progress?.pending && event.ctrlKey)) {
      const cancel = isCancel(event);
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
    if (event.ctrlKey && !event.altKey && !event.metaKey) {
      if (isCancel(event)) {
        event.preventDefault();
        abandon();
        return;
      }
      if (event.key.toLowerCase() === 'l') {
        event.preventDefault();
        clearScreen();
        return;
      }
    }
    prompt.handleKeys(event);
  }

  // A real terminal takes the keyboard wherever you click in it.
  function focusFromClick(event: MouseEvent) {
    if (
      event.target instanceof Element &&
      !event.target.closest('a, button, textarea') &&
      !window.getSelection()?.toString() &&
      finePointer.matches
    )
      inputRef.current?.focus({ preventScroll: true });
  }

  function runShortcut(command: string) {
    if (command === 'cat') {
      if (!input) prompt.edit('cat ');
      // This one only prepares the prompt, so the path needs typing.
      inputRef.current?.focus();
    } else {
      runCommand(command, true);
      focusPrompt();
    }
  }

  return (
    <Container className={embedded ? 'embedded-terminal' : 'layout'}>
      {!embedded && <Masthead />}

      <section
        className="window"
        data-terminal-theme={theme}
        aria-label="Essa’s portfolio terminal"
        onClickCapture={onClickCapture}
      >
        <div
          className="terminal"
          ref={terminalRef}
          onClick={focusFromClick}
          onScroll={onScroll}
        >
          {welcome && (
            <div className="welcome">
              <Banner
                play={active && !still && last?.command !== 'banner'}
                controls={!still && last?.command !== 'banner'}
                typed={still ? 0 : input.length}
              >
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
              </Banner>
            </div>
          )}

          {memoryOnly && (
            <p role="status" className="error">
              Guest file storage is unavailable. File changes last for this
              session only.
            </p>
          )}
          <Transcript
            entries={entries}
            theme={theme}
            play={active && !still}
            controls={!still}
            partial={speech.partial}
          />

          {last?.next && (
            <div className="terminal-choices">
              {last.next.map(({ label, run }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => runShortcut(run)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <TerminalActions
            companion={companion}
            play={active && !still}
            controls={!still}
            typed={input.length}
            duel={last?.duel}
            counting={isCounting(last?.duel, speech.partial?.text)}
            discovery={last?.discovery}
            runShortcut={runShortcut}
            openCompanion={() => openCompanion()}
            toggleSound={() => companion.toggleSound(nextId.current++)}
            forget={forget}
            focusPrompt={focusPrompt}
          />
          {last?.listPath && (
            <div className="terminal-choices">
              <button
                type="button"
                onClick={() => runShortcut('ls ' + last.listPath)}
              >
                List files in {last.listPath}
              </button>
            </div>
          )}
          {(demoRequest > 0 || last?.project) && (
            <ProjectActions
              waiting={prompt.offerDemo && input !== demoCommand}
              read={Boolean(last?.project && !prompt.offerDemo)}
              run={runShortcut}
              onTrace={onTrace}
              onProject={onProject}
            />
          )}
          <CommandLine
            prompt={prompt}
            cwd={cwd}
            user={user}
            known={known}
            demo={demoRequest > 0}
            run={runCommand}
            handleKeys={handleKeys}
            companion={enabled}
          />
        </div>

        <Shortcuts
          run={runShortcut}
          complete={() =>
            prompt.ghost ? prompt.acceptGhost() : prompt.complete(1, false)
          }
          browse={prompt.browseHistory}
        />
        <TerminalStatus cwd={cwd} home={home} companion={enabled} />
      </section>
    </Container>
  );
}
