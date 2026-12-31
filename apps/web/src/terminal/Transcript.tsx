import { CommandOutput, Highlight, Prompt, type Entry } from './Output';
import { parse } from './request';
import type { Theme } from './themes';

/** The lines that ran, each with what it printed */
export function Transcript({
  entries,
  theme,
  play,
  controls,
  partial,
}: {
  entries: Entry[];
  theme: Theme;
  /** Drawings in the last line may move. */
  play: boolean;
  /** The last line may have a pause button. */
  controls: boolean;
  /** The part of a reply that Hammy has said so far */
  partial?: { id: number; text: string } | null;
}) {
  const last = entries.at(-1);
  return (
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
              {entry.error && (entry.command === 'unknown' ? '127 ' : '1 ')}
              {entry.at}
            </span>
          </div>
          <div className="output">
            <CommandOutput
              entry={entry}
              play={play && entry === last}
              controls={controls && entry === last}
              theme={theme}
              partial={partial?.id === entry.id ? partial.text : undefined}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
