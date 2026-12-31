import { useState, type ReactNode } from 'react';
import { commands, usage, type CommandName } from '@portfolio/shell';
import { version } from '../../../../package.json';
import { portfolio } from '../portfolio/data';
import { EmailLink } from '../portfolio/Entries';
import { profiles } from '../portfolio/profiles';
import { artNames, gallery, isArt, say, type ArtName } from './art';
import type { Choice } from './chat';
import { normalize, type Mood } from './dialogue';
import { Facts } from './Facts';
import { home, type FileResult } from './files';
import { Hands } from './Hands';
import { chant, type Duel } from './hands-art';
import { Scene } from './Scene';
import { themeNames, themes, type Theme } from './themes';

function LinkedInLink() {
  return (
    <a href={profiles.LinkedIn} target="_blank" rel="noopener noreferrer">
      LinkedIn<span className="sr-only"> (new tab)</span>
    </a>
  );
}

export interface Entry {
  id: number;
  submitted: string;
  /** A catalog command, or answer, cancelled or unknown. */
  command: string;
  arg?: string;
  output?: string;
  error?: boolean;
  mood?: Mood;
  art?: ArtName;
  /** A throw of rock paper scissors. */
  duel?: Duel;
  links?: string[];
  next?: Choice[];
  discovery?: FileResult['discovery'];
  listing?: FileResult['listing'];
  cwd: string;
  user: string;
  at: string;
  companion?: boolean;
  project?: boolean;
  listPath?: string;
}

export function Prompt({
  cwd = home,
  user = 'guest',
  companion = false,
}: {
  cwd?: string;
  user?: string;
  companion?: boolean;
}) {
  const label = cwd === home ? '~' : cwd.split('/').at(-1) || '/';
  return (
    <span className="prompt" aria-hidden="true">
      <span className="prompt-name">{user}@essa</span>
      <span className="prompt-path" title={cwd}>
        {label}
      </span>
      {companion && <span className="prompt-mode">hammy</span>}
      <span className="prompt-symbol">%</span>
    </span>
  );
}

/** Colors the command name the way zsh highlighting does. */
export function Highlight({ line, known }: { line: string; known: boolean }) {
  const [, space, word, rest] = /^(\s*)(\S*)(.*)$/s.exec(line) ?? [
    '',
    '',
    '',
    line,
  ];
  if (!known) return line;
  return (
    <>
      {space}
      <span className="known-command">{word}</span>
      {rest}
    </>
  );
}

// Read when a line is printed, so the globe keeps the light it was drawn in.
function useHour() {
  return useState(() => {
    const now = new Date();
    return now.getHours() + now.getMinutes() / 60;
  })[0];
}

export function Banner({
  play,
  controls,
  typed,
  children,
}: {
  play: boolean;
  controls: boolean;
  typed?: number;
  children?: ReactNode;
}) {
  return (
    <div className="session-banner">
      <Scene play={play} hour={useHour()} controls={controls} typed={typed} />
      <div>
        <div className="banner-caption">
          <strong>Welcome to my terminal.</strong>
          <span className="release">
            <span className="sr-only">Portfolio version </span>v{version}
          </span>
        </div>
        <p className="intro">I’m Essa, a software engineer.</p>
        {children}
      </div>
    </div>
  );
}

// Opens beside the Terminal so its transcript and draft stay in place.
function PageLink({ href }: { href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener">
      {href}
      <span className="sr-only"> (new tab)</span>
    </a>
  );
}

const Art = ({ text }: { text: string }) => (
  <pre className="ascii drawing" aria-hidden="true">
    {text}
  </pre>
);

const Palette = () => (
  <span className="palette" aria-hidden="true">
    {['muted', 'accent', 'cyan', 'green', 'amber', 'pink'].map((color) => (
      <i key={color} data-color={color} />
    ))}
  </span>
);

const groups: Record<string, CommandName[]> = {
  Portfolio: [
    'whoami',
    'projects',
    'skills',
    'experience',
    'resume',
    'contact',
    'github',
  ],
  Files: ['ls', 'cat', 'cd', 'tree', 'pwd'],
  Shell: ['help', 'man', 'history', 'echo', 'date', 'clear', 'exit'],
  Fun: ['neofetch', 'theme', 'art', 'say', 'play', 'banner'],
};
export const listed = Object.values(groups).flat();

function Help() {
  return (
    <div className="help-output">
      {Object.entries(groups).map(([group, names]) => (
        <section key={group}>
          <h3>{group}</h3>
          <dl>
            {names.map((name) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>
                  {commands[name]}
                  {usage[name]?.includes(' ') && (
                    <span className="usage"> {usage[name]}</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      <p>
        You can also ask in plain words, like “Can I see your CV?”, “Are you
        open to work?” or “What is this built with?”
      </p>
    </div>
  );
}

function Neofetch({ entry }: { entry: Entry }) {
  // The details were read when the command ran, so old output stays put.
  const details = (entry.output ?? '')
    .split('\n')
    .map((line) => line.split('\t'));
  return (
    <div className="neofetch">
      <Art text={gallery.computer.join('\n')} />
      <div>
        <strong>{entry.user}@essa</strong>
        <dl>
          {details.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <Palette />
      </div>
    </div>
  );
}

/** Whether Hammy is still saying the count before a throw. */
export const isCounting = (duel?: Duel, partial?: string) =>
  Boolean(duel?.mine && partial !== undefined && partial.length < chant.length);

export interface OutputProps {
  entry: Entry;
  partial?: string;
  play: boolean;
  controls: boolean;
  theme: Theme;
}

export function CommandOutput({
  entry,
  partial,
  play,
  controls,
  theme,
}: OutputProps) {
  switch (entry.command) {
    case 'cancelled':
      return null;
    case 'answer':
      // Hammy plays in his own drawing. Otherwise two hands do.
      if (entry.duel && !entry.mood)
        return (
          <div className="terminal-answer">
            <Hands duel={entry.duel} play={play} text={entry.output} />
          </div>
        );
      return (
        <div
          className={
            entry.mood ? 'terminal-answer from-companion' : 'terminal-answer'
          }
        >
          {entry.art && <Art text={gallery[entry.art].join('\n')} />}
          {entry.mood && (
            <strong>
              Hammy
              {/* Its mood would give the throw away. */}
              {!isCounting(entry.duel, partial) && ' · ' + entry.mood}{' '}
            </strong>
          )}
          <span>
            {partial !== undefined && <span aria-hidden="true">{partial}</span>}
            {/* Stays mounted, so the live log reads the reply once. */}
            <span className={partial === undefined ? undefined : 'sr-only'}>
              {entry.output}
            </span>
          </span>
          {entry.links?.map((href) => (
            <span key={href}>
              {' '}
              <PageLink href={href} />
            </span>
          ))}
        </div>
      );
    case 'ls':
      if (entry.listing?.length)
        return (
          <pre
            className="file-output listing"
            data-long={entry.listing[0].detail ? '' : undefined}
          >
            {entry.listing.map(({ name, directory, detail }, i) => (
              <span key={name}>
                {i > 0 && '\n'}
                {detail && <span className="file-detail">{detail} </span>}
                <span className={directory ? 'directory' : undefined}>
                  {name}
                </span>
              </span>
            ))}
          </pre>
        );
    // Empty folders and errors print like any other file output.
    // falls through
    case 'cd':
    case 'pwd':
    case 'cat':
    case 'tree':
    case 'echo':
    case 'date':
    case 'history':
    case 'man':
    case 'note':
      return entry.error ? (
        <p className="error">{entry.output}</p>
      ) : (
        <pre className="file-output">{entry.output ?? 'Reading…'}</pre>
      );
    case 'help':
      return <Help />;
    case 'whoami':
      return (
        <p>
          {portfolio.name} · {portfolio.Role} <PageLink href="/about/" />
        </p>
      );
    case 'projects':
    case 'skills':
    case 'experience':
    case 'resume':
      return <Facts command={entry.command} PageLink={PageLink} />;
    case 'contact': {
      const question = normalize(entry.submitted);
      const wantsLinkedIn = /\blinked ?in\b/.test(question);
      if (
        portfolio.email &&
        /\b(available|availability|open to|looking for|hire|hiring|freelance|start|join|begin)\b/i.test(
          question,
        )
      )
        return (
          <p>
            Want to check my current availability?{' '}
            <EmailLink email={portfolio.email} /> with the role and your
            timeline.
            {wantsLinkedIn && (
              <>
                {' '}
                Find me on <LinkedInLink />.
              </>
            )}
          </p>
        );
      if (wantsLinkedIn)
        return (
          <p>
            Find me on <LinkedInLink />.
          </p>
        );
      return (
        <p>
          {portfolio.email ? (
            <>
              <EmailLink email={portfolio.email} /> or find my code on{' '}
            </>
          ) : (
            <>
              No email address, phone number or availability is published here
              yet. You can find my code on{' '}
            </>
          )}
          <a href={profiles.GitHub} target="_blank" rel="noopener noreferrer">
            github.com/essarebano
            <span className="sr-only"> (new tab)</span>
          </a>
          . Connect with me on <LinkedInLink /> or visit my profile at{' '}
          <PageLink href="/about/" />.
        </p>
      );
    }
    case 'github':
      return (
        <p>
          <a href={profiles.GitHub} target="_blank" rel="noopener noreferrer">
            github.com/essarebano (new tab)
          </a>
        </p>
      );
    case 'banner':
      return <Banner play={play} controls={controls} />;
    case 'exit':
      return (
        <>
          <Scene play={play} hour={0} goodnight />
          <p>
            Good night. One light stays on. You can close the window, or keep
            typing.
          </p>
        </>
      );
    case 'neofetch':
      return <Neofetch entry={entry} />;
    case 'theme':
      return entry.output ? (
        <p className={entry.error ? 'error' : undefined}>
          {entry.output} {!entry.error && <Palette />}
        </p>
      ) : (
        <dl className="option-list">
          {themeNames.map((name) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>
                {themes[name]}
                {name === theme && ' (current)'}
              </dd>
            </div>
          ))}
        </dl>
      );
    case 'art':
      return entry.error ? (
        <p className="error">{entry.output}</p>
      ) : entry.arg && isArt(entry.arg) ? (
        <>
          <Art text={gallery[entry.arg].join('\n')} />
          <span className="sr-only">ASCII drawing of a {entry.arg}.</span>
        </>
      ) : (
        <p>Pick a drawing: {artNames.join(', ')}.</p>
      );
    case 'say':
      return (
        <>
          <Art text={say(entry.arg ?? '')} />
          <span className="sr-only">
            The snail says: {entry.arg || 'Take your time.'}
          </span>
        </>
      );
    default:
      return <p className="error">{entry.output}</p>;
  }
}
