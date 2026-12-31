import {
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { commands, usage, type CommandName } from '@portfolio/shell';
import { version } from '../../../../package.json';
import { demoProject, portfolio } from '../portfolio/data';
import { profiles } from '../portfolio/profiles';
import { demoCommand } from '../portfolio/demo';
import { guestFiles } from '../adapters/guest-files';
import { artNames, isArt } from './art';
import {
  accepts,
  assurance,
  changesSubject,
  chat,
  crisis,
  declines,
  facts,
  followUps,
  gameChoices,
  gameMenu,
  gameNames,
  gamePhrase,
  introduction,
  newContext,
  playGame,
  readsAsCommand,
  startGame,
  starters,
  unpublished,
  wantsGame,
  type Choice,
  type Game,
  type Reply,
} from './chat';
import { aboutSkills } from './skills';
import {
  completePath,
  completeWord,
  suggest,
  type Completion,
} from './completion';
import { isQuestion, normalize } from './dialogue';
import { chant } from './hands-art';
import { fileCommand, home, isFileCommand, type FileCommand } from './files';
import {
  Banner,
  CommandOutput,
  Highlight,
  isCounting,
  listed,
  Prompt,
  type Entry,
} from './Output';
import { useReducedMotion } from './Motion';
import {
  correction,
  durable,
  operators,
  parse,
  phrase,
  unsupported,
  type Call,
} from './request';
import { echo, habit, manual, recovery } from './system';
import { TerminalActions } from './TerminalActions';
import { isTheme, readTheme, saveTheme, themeNames } from './themes';
import { useCompanion } from './useCompanion';
import './terminal.css';

// The strip under the transcript. Everything else is listed by help.
const shortcuts = {
  Portfolio: [
    'projects',
    'experience',
    'resume',
    'contact',
    'skills',
    'whoami',
    'github',
  ],
  Files: ['ls', 'cat', 'cd', 'tree'],
  Shell: ['help', 'play', 'theme', 'art', 'neofetch', 'clear'],
} satisfies Record<string, CommandName[]>;

const argumentValues = {
  theme: themeNames,
  art: artNames,
  play: gameNames,
  man: ['essa', ...listed],
};

// The command that was meant, and one other place to go.
const useInstead = (name: string, run: string): Choice[] => [
  { label: 'Use ' + name, run },
  starters[name === 'help' ? 0 : 2],
];

const clock = (now: Date) =>
  String(now.getHours()).padStart(2, '0') +
  ':' +
  String(now.getMinutes()).padStart(2, '0');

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
  const [input, setInput] = useState(demoRequest ? demoCommand : '');
  const [seenDemo, setSeenDemo] = useState(demoRequest);
  const [offerDemo, setOfferDemo] = useState(false);
  if (seenDemo !== demoRequest) {
    setSeenDemo(demoRequest);
    if (demoRequest && !input) setInput(demoCommand);
    setOfferDemo(Boolean(input && input !== demoCommand));
  }
  const [entries, setEntries] = useState<Entry[]>([]);
  const [welcome, setWelcome] = useState(true);
  const [history, setHistory] = useState(() => historyStore?.read() ?? []);
  // Freeze the list while browsing. A shortcut can append to live history
  // and evict its oldest entry without moving the visitor's place.
  const recall = useRef<{
    items: string[];
    index: number;
    draft: string;
  } | null>(null);
  const memoryOnly = useSyncExternalStore(
    guestFiles.subscribeToStorage,
    guestFiles.isMemoryOnly,
  );
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const terminalRef = useRef<HTMLDivElement>(null);
  const view = useRef({ atEnd: false, height: 0 });
  const pressed = useRef<Element | null>(null);
  const nextId = useRef(0);
  const systemStill = useReducedMotion();
  // The desktop has already weighed the system setting against its own.
  const still = embedded ? reduced : systemStill;
  const companion = useCompanion(active, still);
  const { progress, enabled, speech } = companion;
  const context = useRef(newContext());
  const game = useRef<Game | null>(null);
  const [user, setUser] = useState('guest');
  const [theme, setTheme] = useState(readTheme);
  const [menu, setMenu] = useState<(Completion & { index: number }) | null>(
    null,
  );
  // Escape lets the next Tab leave the prompt, so nobody is trapped in it.
  const releaseTab = useRef(false);
  const runRef = useRef<HTMLButtonElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const names = progress ? [...listed, 'hammy'] : listed;
  // Offer a suggestion only where the visitor can see it.
  const [wrapped, setWrapped] = useState(false);
  const ghost =
    menu || wrapped || window.matchMedia('(forced-colors: active)').matches
      ? ''
      : suggest(input, history, names);
  const known =
    parse(input.trimStart()) !== null ||
    Boolean(progress && /^\s*hammy\s*$/i.test(input));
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
    if (entry.error) entry.next ??= recovery;
    setEntries((current) => [...current.slice(-99), entry]);
  }
  function edit(value: string) {
    speech.stop();
    setInput(value);
    setMenu(null);
    releaseTab.current = false;
  }
  function clearScreen() {
    speech.stop();
    generation.current++;
    game.current = null;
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
    game.current = null;
    context.current = newContext();
    setUser('guest');
    setEntries([]);
    setWelcome(true);
    setInput('');
    const saved = historyStore?.read() ?? [];
    setHistory(saved);
    recall.current = null;
    focusPrompt();
  }
  function focusPrompt() {
    // On touch this would open the keyboard over the reply.
    if (window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus();
  }
  function openCompanion(next?: Choice[]) {
    const id = nextId.current++;
    game.current = null;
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
    if (
      !embedded &&
      !demoRequest &&
      window.matchMedia('(pointer: fine)').matches
    ) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [embedded, demoRequest]);

  // Coming back focuses the prompt when there is a mouse, so a small tile
  // has to show it, even below a welcome that no command has followed yet.
  const opened = useRef(false);
  useLayoutEffect(() => {
    const back = opened.current && active;
    opened.current = true;
    if (!back || !window.matchMedia('(pointer: fine)').matches) return;
    const terminal = terminalRef.current!;
    // Do not move a button of the welcome from under the press on it.
    if (terminal.matches(':active')) return;
    view.current.atEnd = true;
    terminal.scrollTop = terminal.scrollHeight;
  }, [active]);

  useLayoutEffect(() => {
    const terminal = terminalRef.current;
    if (!terminal || !active) return;
    // Open at the first line of the welcome, then follow the prompt.
    if (entries.length || demoRequest) {
      view.current.atEnd = true;
      terminal.scrollTop = terminal.scrollHeight;
    }
    // Narrow windows scroll the host pane instead of the transcript.
    if (
      embedded &&
      (entries.length || demoRequest) &&
      terminal.scrollHeight <= terminal.clientHeight
    ) {
      inputRef.current?.form?.scrollIntoView({ block: 'nearest' });
    }
  }, [entries, speech.partial, enabled, embedded, active, demoRequest, menu]);

  // A phone keyboard changes the height. Stay at the end if the visitor is there.
  useLayoutEffect(() => {
    const terminal = terminalRef.current!;
    const follow = () => {
      view.current.height = terminal.clientHeight;
      if (view.current.atEnd) terminal.scrollTop = terminal.scrollHeight;
    };
    const observer = new ResizeObserver(follow);
    observer.observe(terminal);
    return () => observer.disconnect();
  }, []);

  // A press can remove its own button. On touch nothing else takes the focus,
  // so keep a screen reader's place at the line that ran, before its reply.
  useLayoutEffect(() => {
    if (!pressed.current || pressed.current.isConnected) return;
    pressed.current = null;
    const lost =
      !document.activeElement || document.activeElement === document.body;
    const find = (selector: string) =>
      terminalRef.current?.querySelector<HTMLElement>(selector);
    if (lost)
      (find('.entry:last-child .echo') ?? find('.welcome .hint button'))?.focus(
        { preventScroll: true },
      );
  });

  // A long line grows the prompt. Keep the new row in view for whoever types.
  useLayoutEffect(() => {
    const field = fieldRef.current;
    const terminal = terminalRef.current;
    if (!field || !terminal) return;
    let last = field.clientHeight;
    const observer = new ResizeObserver(() => {
      const height = field.clientHeight;
      const { lineHeight, paddingTop } = getComputedStyle(inputRef.current!);
      setWrapped(
        height > 1.5 * parseFloat(lineHeight) + 2 * parseFloat(paddingTop),
      );
      if (height !== last && view.current.atEnd)
        terminal.scrollTop = terminal.scrollHeight;
      last = height;
    });
    observer.observe(field);
    return () => observer.disconnect();
  }, []);

  function summary() {
    const minutes = Math.floor(performance.now() / 60000);
    return [
      ['System', demoProject.title + ' v' + version],
      ['Owner', portfolio.name + ', ' + portfolio.Role],
      ['Shell', 'zsh style, with a snail'],
      ['Theme', theme],
      ['Font', 'Fira Code'],
      ['Window', innerWidth + ' × ' + innerHeight],
      ['Session', minutes ? minutes + ' min' : 'just started'],
      ['Built with', 'React, TypeScript, Vite'],
    ]
      .map((row) => row.join('\t'))
      .join('\n');
  }

  /** What a catalog command prints, apart from the file commands. */
  function print({ command, arg }: Call, recent: string[]): Partial<Entry> {
    const value = arg.trim().toLowerCase();
    switch (command) {
      case 'echo':
        return echo('echo ' + arg, {
          HOME: home,
          PWD: directory.current,
          USER: user,
          SHELL: 'zsh',
          THEME: theme,
        });
      case 'man':
        return manual(arg.trim(), portfolio.Role);
      case 'date':
        return { output: new Date().toString() };
      case 'history':
        return {
          output: recent
            .map((line, i) => String(i + 1).padStart(4) + '  ' + line)
            .join('\n'),
        };
      case 'neofetch':
        return { output: summary() };
      case 'say':
        return { arg: arg.trim() };
      case 'art':
        return !value || isArt(value)
          ? {
              arg: value,
              next: artNames
                .filter((name) => name !== value)
                .slice(0, value ? 3 : undefined)
                .map((name) => ({
                  label: 'Draw a ' + name,
                  run: 'art ' + name,
                })),
            }
          : {
              output: `There’s no drawing called ${arg.trim()}. Pick one: ${artNames.join(', ')}.`,
              error: true,
              next: [{ label: 'Show the art', run: 'art' }, ...starters],
            };
      case 'theme': {
        if (!value)
          return {
            next: themeNames
              .filter((name) => name !== theme)
              .map((name) => ({ label: 'Use ' + name, run: 'theme ' + name })),
          };
        if (!isTheme(value))
          return {
            output: `There’s no theme called ${arg.trim()}. Pick one: ${themeNames.join(', ')}.`,
            error: true,
            next: [{ label: 'See the themes', run: 'theme' }, ...starters],
          };
        setTheme(value);
        return {
          output:
            `Theme set to ${value}.` +
            (saveTheme(value) ? '' : ' It lasts for this page only.'),
        };
      }
      default:
        return { next: followUps[command] };
    }
  }

  /** Prints a reply, which Hammy says aloud when he is open. */
  function respond(reply: Reply, id: number): Partial<Entry> {
    const { mood = 'grumpy', next, links, art, duel } = reply;
    // Hammy counts aloud, so his throw lands on the last word.
    const text = enabled && duel?.mine ? chant + reply.text : reply.text;
    context.current.invite = reply.invite ?? null;
    if (enabled) companion.say(text, mood, id);
    return {
      command: 'answer',
      output: text,
      mood: enabled ? mood : undefined,
      next,
      links,
      art,
      duel,
    };
  }

  function begin(q: string, id: number) {
    const started = startGame(q, context.current.turn, Math.random);
    if (!started) return null;
    context.current.turn++;
    game.current = started.game;
    return respond(started.reply, id);
  }

  /** The games, plus Hammy as an opponent once the visitor has found him. */
  function offerGames(id: number) {
    const menu = gameMenu();
    if (progress && !enabled)
      menu.next = [
        ...gameChoices,
        { label: 'Play with Hammy', run: 'Play with Hammy' },
      ];
    return respond(menu, id);
  }

  function play(arg: string, id: number): Partial<Entry> {
    const name = normalize(arg);
    if (!name) return offerGames(id);
    return (
      begin(gamePhrase(name), id) ?? {
        output: `There’s no game called ${arg.trim()}. Pick one: ${gameNames.join(', ')}.`,
        error: true,
        next: gameChoices,
      }
    );
  }

  /** Answers a line that isn’t a command. */
  function converse(submitted: string, id: number): Partial<Entry> {
    const q = normalize(submitted);
    const { invite, offer, topic } = context.current;
    // Only chat() can carry a topic on.
    Object.assign(context.current, { invite: null, offer: null, topic: null });
    const answer = (reply: Reply) => respond(reply, id);
    const urgent = crisis(submitted);
    if (urgent) {
      game.current = null;
      return answer(urgent);
    }
    if (game.current && changesSubject(game.current, submitted))
      game.current = null;
    if (game.current) {
      const turn = playGame(game.current, submitted);
      game.current = turn.game;
      return answer(turn.reply);
    }
    if (invite && accepts(q)) return converse(invite, id);
    if (invite && declines(q))
      return answer({
        text: 'No problem. What would you like to do next?',
        next: starters,
      });
    const started = begin(q, id);
    if (started) return started;
    if (wantsGame(q)) return offerGames(id);
    const local = habit(submitted);
    if (local) return { command: 'note', ...local };
    const skill = aboutSkills(submitted, portfolio.Skills, enabled);
    if (skill) return answer(skill);
    const personal = unpublished(submitted, enabled);
    if (personal) return answer(personal);

    const [first] = /^\S+/.exec(submitted)!;
    const typo = isQuestion(submitted) ? null : correction(submitted, names);
    const name = introduction(submitted);
    if (name) setUser(name.split(' ')[0].toLowerCase());
    if (enabled && name) {
      context.current.name = name;
      return answer({
        text: name + '! That’s a good name. I’ll keep it until you leave.',
        mood: 'delighted',
      });
    }
    const known = companion.knows(submitted);
    const plain =
      enabled && !known
        ? (facts(submitted, context.current.name, new Date()) ??
          assurance(submitted))
        : null;
    if (plain) return answer(plain);
    if (enabled && (known || (!typo && !readsAsCommand(submitted)))) {
      const reply = companion.talk(submitted, id);
      if (reply) {
        // Several of these lines offer a joke, so “yes” should tell one.
        if (/\bjoke\b/.test(q + ' ' + reply.text))
          context.current.invite = 'Tell me a joke';
        return {
          command: 'answer',
          output: reply.text,
          mood: reply.mood,
          art: reply.art,
          next: reply.lost ? starters : undefined,
        };
      }
    }
    if (!enabled) {
      Object.assign(context.current, { offer, topic });
      const reply = chat(submitted, context.current, new Date());
      if (reply && !(reply.vague && typo)) return answer(reply);
    }
    const command = first.toLowerCase();
    if (Object.hasOwn(commands, command))
      return {
        command: 'unknown',
        output: operators.test(submitted)
          ? unsupported
          : Object.hasOwn(usage, command)
            ? `Usage: ${usage[command as CommandName]}`
            : `${command} doesn’t take anything after it.`,
        error: true,
        next: useInstead(command, command),
      };
    return {
      command: 'unknown',
      error: true,
      output:
        `Command not found: ${first}. ` +
        (typo
          ? `Did you mean ${typo}?`
          : 'Type help to see what’s available, or ask in plain words.'),
      next: typo
        ? useInstead(
            typo,
            Object.hasOwn(usage, typo)
              ? typo + submitted.slice(first.length)
              : typo,
          )
        : starters,
    };
  }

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
    setMenu(null);
    if (!keepInput) {
      setInput('');
      recall.current = null;
    }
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
    const leaving = game.current && /^(quit|exit)[.!]*$/i.test(line.trim());
    const typed = leaving ? null : parse(line);
    const call = typed ?? (leaving ? null : phrase(line, portfolio.Skills));
    const submitted =
      typed && isFileCommand(typed.command) ? line : line.trimEnd();
    companion.begin(submitted, call !== null);
    if (!keepInput || submitted === demoCommand) setOfferDemo(false);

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
    if (call) {
      game.current = null;
      Object.assign(context.current, {
        invite: null,
        offer: null,
        topic: null,
      });
    }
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
    add({
      ...entry,
      ...(!call
        ? converse(submitted, id)
        : call.command === 'play'
          ? play(call.arg, id)
          : print(call, retained)),
    });
  }

  function acceptGhost() {
    edit(input + ghost);
  }
  /** Returns false when there is nothing to complete, so Tab can move on. */
  function offer(options: Completion) {
    const { lines, shared } = options;
    if (!lines.length || (lines.length === 1 && lines[0] === input))
      return false;
    edit(shared.length > input.length || lines.length === 1 ? shared : input);
    if (lines.length > 1) setMenu({ ...options, index: -1 });
    return true;
  }
  function complete(step = 1, fromKeyboard = true) {
    if (menu) {
      const count = menu.lines.length;
      const index =
        menu.index < 0 && step < 0
          ? count - 1
          : (menu.index + step + count) % count;
      setMenu({ ...menu, index });
      setInput(menu.lines[index]);
      return true;
    }
    if (!input.trim() || releaseTab.current) return false;
    const word = completeWord(input, names, argumentValues);
    if (word) return offer(word);
    void completePath(input, directory.current).then((options) => {
      const prompt = inputRef.current;
      // Ignore a late answer for text the visitor has since changed.
      if (prompt?.value !== input) return;
      if (!offer(options) && fromKeyboard) runRef.current?.focus();
    });
    return true;
  }
  function browseHistory(step: -1 | 1) {
    if (!history.length) return;
    const { items, index, draft } = recall.current ?? {
      items: history,
      index: history.length,
      draft: input,
    };
    const next = index + step;
    if (next < 0 || next > items.length) return;
    setMenu(null);
    releaseTab.current = false;
    if (next === items.length) {
      recall.current = null;
      setInput(draft);
    } else {
      recall.current = { items, index: next, draft };
      setInput(items[next]);
    }
  }
  function abandon() {
    const playing = game.current !== null;
    game.current = null;
    companion.cancelOffer();
    if (!input && !playing) return;
    add({
      id: nextId.current++,
      submitted: input + '^C',
      command: 'cancelled',
      ...stamp(),
    });
    recall.current = null;
    edit('');
  }

  function handleKeys(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Safari ends a composition before the Enter that confirmed it.
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229)
      return;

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
    if (event.key === 'Enter') {
      event.preventDefault();
      if (!event.repeat) event.currentTarget.form!.requestSubmit();
      return;
    }
    const { selectionStart, selectionEnd } = event.currentTarget;
    if (event.ctrlKey && !event.altKey && !event.metaKey) {
      const key = event.key.toLowerCase();
      // Selected text still copies with Ctrl+C.
      if (
        key === 'c' &&
        selectionStart === selectionEnd &&
        !window.getSelection()?.toString()
      ) {
        event.preventDefault();
        abandon();
      } else if (key === 'l') {
        event.preventDefault();
        clearScreen();
      } else if (key === 'u') {
        event.preventDefault();
        const prompt = event.currentTarget;
        edit(input.slice(selectionEnd ?? input.length));
        requestAnimationFrame(() => prompt.setSelectionRange(0, 0));
      }
      return;
    }
    if (event.key === 'Escape') {
      releaseTab.current = true;
      if (!menu) return;
      event.preventDefault();
      setMenu(null);
      return;
    }
    if (event.key === 'Tab') {
      if (event.shiftKey ? menu && complete(-1) : complete())
        event.preventDefault();
      return;
    }
    if (
      ghost &&
      (event.key === 'ArrowRight' || event.key === 'End') &&
      !event.shiftKey &&
      selectionStart === input.length
    ) {
      event.preventDefault();
      acceptGhost();
      return;
    }
    // As in a shell, these reach the ends of the whole line, not of one row.
    if (
      (event.key === 'Home' || event.key === 'End') &&
      !event.altKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      const prompt = event.currentTarget;
      const end = event.key === 'End' ? input.length : 0;
      // The side of a selection that Shift leaves in place.
      const anchor =
        prompt.selectionDirection === 'backward'
          ? selectionEnd
          : selectionStart;
      if (!event.shiftKey) prompt.setSelectionRange(end, end);
      else if (end < anchor) prompt.setSelectionRange(end, anchor, 'backward');
      else prompt.setSelectionRange(anchor, end, 'forward');
      return;
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      if (!history.length) return;
      event.preventDefault();
      browseHistory(event.key === 'ArrowUp' ? -1 : 1);
    }
  }

  // A real terminal takes the keyboard wherever you click in it.
  function focusFromClick(event: MouseEvent) {
    if (
      event.target instanceof Element &&
      !event.target.closest('a, button, textarea') &&
      !window.getSelection()?.toString() &&
      window.matchMedia('(pointer: fine)').matches
    )
      inputRef.current?.focus({ preventScroll: true });
  }

  function runShortcut(command: string) {
    if (command === 'cat') {
      if (!input) edit('cat ');
      // This one only prepares the prompt, so the path needs typing.
      inputRef.current?.focus();
    } else {
      runCommand(command, true);
      focusPrompt();
    }
  }

  return (
    <Container className={embedded ? 'embedded-terminal' : 'layout'}>
      {!embedded && (
        <header className="masthead">
          <h1 className="brand">
            <img src="/favicon.svg" alt="" width="32" height="32" />
            <span>
              essa<span className="brand-suffix"> / portfolio</span>
            </span>
          </h1>
          <nav aria-label="Terminal links">
            <a className="profile-link" href="/projects/">
              Projects
            </a>
            {typeof portfolio.CV !== 'string' && (
              <a className="profile-link" href="/resume/">
                CV
              </a>
            )}
            <a className="profile-link" href="/desktop.html">
              Desktop
            </a>
            <a className="profile-link" href={profiles.GitHub}>
              GitHub
            </a>
          </nav>
        </header>
      )}

      <section
        className="window"
        data-terminal-theme={theme}
        aria-label="Essa’s portfolio terminal"
        onClickCapture={({ target }) => {
          pressed.current = (target as Element).closest('button');
        }}
      >
        <div
          className="terminal"
          ref={terminalRef}
          onClick={focusFromClick}
          onScroll={({ currentTarget: pane }) => {
            // A new height can scroll it too. Only the visitor lets go of the end.
            if (pane.clientHeight === view.current.height)
              view.current.atEnd =
                pane.scrollHeight - pane.clientHeight - pane.scrollTop < 8;
          }}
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
          <div className="transcript" role="log" aria-label="Command output">
            {entries.map((entry) => (
              <div className="entry" key={entry.id}>
                <div className="echo" tabIndex={-1}>
                  <Prompt
                    cwd={entry.cwd}
                    user={entry.user}
                    companion={entry.companion}
                  />{' '}
                  <span className="echo-line">
                    <Highlight
                      line={entry.submitted}
                      known={
                        entry.command !== 'cancelled' &&
                        parse(entry.submitted) !== null
                      }
                    />
                  </span>
                  <span
                    className="echo-status"
                    data-failed={entry.error ? '' : undefined}
                    aria-hidden="true"
                  >
                    {entry.error &&
                      (entry.command === 'unknown' ? '127 ' : '1 ')}
                    {entry.at}
                  </span>
                </div>
                <div className="output">
                  <CommandOutput
                    entry={entry}
                    play={active && !still && entry === last}
                    controls={!still && entry === last}
                    theme={theme}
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
            <div className="terminal-choices">
              {offerDemo && input !== demoCommand && (
                <>
                  <span role="status">
                    Your draft is still in the prompt. Choose Read project file
                    to run the example separately.
                  </span>
                  <button
                    type="button"
                    onClick={() => runShortcut(demoCommand)}
                  >
                    Read project file
                  </button>
                </>
              )}
              {last?.project &&
                !offerDemo &&
                (onTrace ? (
                  <button type="button" onClick={onTrace}>
                    How this file is read
                  </button>
                ) : (
                  <a
                    href="https://github.com/essarebano/essarebano.github.io/blob/main/docs/portfolio-os/ARCHITECTURE.md#reading-the-project-file"
                    target="_blank"
                    rel="noopener"
                  >
                    How this file is read
                    <span className="sr-only"> (new tab)</span>
                  </a>
                ))}
              {onProject ? (
                <button type="button" onClick={onProject}>
                  Back to project
                </button>
              ) : (
                <a href="/projects/portfolio-os/">Back to project</a>
              )}
            </div>
          )}
          <form
            className="command-line"
            onSubmit={(event) => {
              event.preventDefault();
              runCommand(input);
            }}
          >
            <label htmlFor="command">
              <Prompt cwd={cwd} user={user} companion={enabled} />
              <span className="sr-only">Terminal command</span>
            </label>
            <div
              className="command-field"
              ref={fieldRef}
              data-ink={input ? '' : undefined}
            >
              {input && (
                <span className="command-ink" aria-hidden="true">
                  <Highlight line={input} known={known} />
                  <span className="ghost">{ghost}</span>
                </span>
              )}
              <textarea
                ref={inputRef}
                id="command"
                rows={1}
                data-initial-focus={demoRequest ? undefined : ''}
                name="command"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="go"
                maxLength={160}
                placeholder="Ask or type a command"
                value={input}
                onChange={(event) => {
                  // Some phone keyboards send a line break, not an Enter key.
                  const { inputType } = event.nativeEvent as InputEvent;
                  if (/^insert(LineBreak|Paragraph)$/.test(inputType))
                    runCommand(input);
                  else edit(event.target.value.replace(/\s*\n\s*/g, ' '));
                }}
                onKeyDown={handleKeys}
              />
            </div>
            <button type="submit" className="run-button" ref={runRef}>
              Run<span aria-hidden="true"> ↵</span>
            </button>
          </form>
          <div className="completions" aria-live="polite">
            <span className="sr-only">
              {menu
                ? menu.index < 0
                  ? `${menu.lines.length} options: ${menu.labels.join(', ')}. Tab moves through them. Press Escape, then Tab to leave.`
                  : `${menu.labels[menu.index]}, option ${menu.index + 1} of ${menu.lines.length}`
                : ghost && `Suggestion: ${input + ghost}. Press End to accept.`}
            </span>
            {menu?.labels.map((label, i) => (
              <span
                key={label}
                className="completion"
                aria-hidden="true"
                data-selected={i === menu.index ? '' : undefined}
              >
                {label}{' '}
              </span>
            ))}
          </div>
        </div>

        <aside className="shortcuts" aria-labelledby="commands-heading">
          <h2 id="commands-heading" className="sr-only">
            Commands
          </h2>
          {/* Phone keyboards have no Tab, arrow or Control keys. */}
          <div className="touch-keys" role="group" aria-label="Terminal keys">
            <button
              type="button"
              aria-label="Tab, complete"
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => (ghost ? acceptGhost() : complete(1, false))}
            >
              Tab
            </button>
            <button
              type="button"
              aria-label="Previous command"
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => browseHistory(-1)}
            >
              ↑
            </button>
            <button
              type="button"
              aria-label="Next command"
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => browseHistory(1)}
            >
              ↓
            </button>
          </div>
          {Object.entries(shortcuts).map(([group, names]) => (
            <ul key={group} aria-label={group}>
              {names.map((command) => (
                <li key={command}>
                  <button
                    type="button"
                    title={commands[command]}
                    onClick={() => runShortcut(command)}
                  >
                    {command}
                  </button>
                </li>
              ))}
            </ul>
          ))}
        </aside>

        <footer className="status-bar">
          <div>
            <span className="status-mode">{enabled ? 'hammy' : 'zsh'}</span>
            <span className="status-path" title={cwd}>
              {cwd === home ? '~' : cwd}
            </span>
          </div>
          <span className="scroll-hint">↔ More commands</span>
          <div className="keyboard-hints">
            <span>
              <kbd>↑</kbd> <kbd>↓</kbd> history
            </span>
            <span>
              <kbd>Tab</kbd> complete
            </span>
            <span>
              <kbd>Ctrl L</kbd> clear
            </span>
          </div>
        </footer>
      </section>
    </Container>
  );
}
