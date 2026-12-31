import { commands, type CommandName } from '@portfolio/shell';
import { portfolio } from '../portfolio/data';
import { profiles } from '../portfolio/profiles';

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

/** The logo and links above the standalone page */
export function Masthead() {
  return (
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
  );
}

/** The commands to press, with the keys that a phone lacks */
export function Shortcuts({
  run,
  complete,
  browse,
}: {
  run: (command: string) => void;
  complete: () => void;
  /** Go through the history, back or forward. */
  browse: (step: -1 | 1) => void;
}) {
  return (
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
          onClick={() => complete()}
        >
          Tab
        </button>
        <button
          type="button"
          aria-label="Previous command"
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => browse(-1)}
        >
          ↑
        </button>
        <button
          type="button"
          aria-label="Next command"
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => browse(1)}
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
                onClick={() => run(command)}
              >
                {command}
              </button>
            </li>
          ))}
        </ul>
      ))}
    </aside>
  );
}

/** Where the visitor is, and the keys worth knowing */
export function TerminalStatus({
  cwd,
  home,
  companion = false,
}: {
  cwd: string;
  /** The folder that is written as ~ */
  home: string;
  companion?: boolean;
}) {
  return (
    <footer className="status-bar">
      <div>
        <span className="status-mode">{companion ? 'hammy' : 'zsh'}</span>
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
  );
}
