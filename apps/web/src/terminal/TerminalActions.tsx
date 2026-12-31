import { closeFriend, familiar, lastHint } from './dialogue';
import { Hamster } from './Hamster';
import type { useCompanion } from './useCompanion';
import type { FileResult } from './files';
import type { Duel } from './hands-art';
import { demoCommand } from '../portfolio/demo';
import { repository } from '../portfolio/profiles';

interface Props {
  companion: ReturnType<typeof useCompanion>;
  runShortcut: (command: string) => void;
  openCompanion: () => void;
  toggleSound: () => void;
  forget: () => void;
  focusPrompt: () => void;
  discovery: FileResult['discovery'];
  play: boolean;
  controls: boolean;
  /** Letters in the prompt, which Hammy watches. */
  typed: number;
  /** The latest throw, while a match with Hammy is on. */
  duel?: Duel;
  counting: boolean;
}
export function TerminalActions({
  companion,
  runShortcut,
  openCompanion,
  toggleSound,
  forget,
  focusPrompt,
  discovery,
  play,
  controls,
  typed,
  duel,
  counting,
}: Props) {
  const { progress, enabled, speech, mood } = companion;
  return (
    <>
      {!progress && companion.temporary && (
        <p role="status" className="error">
          Browser storage could not be cleared. Saved progress may return after
          a reload.
        </p>
      )}
      <div className="terminal-choices">
        {discovery === 'projects' && (
          <>
            <button type="button" onClick={() => runShortcut(demoCommand)}>
              Read PortfolioOS.txt
            </button>
            <button type="button" onClick={() => runShortcut('projects')}>
              Project details
            </button>
            <button
              type="button"
              onClick={() => runShortcut('Show hidden files')}
            >
              Show hidden files
            </button>
            <a href="/projects/" target="_blank" rel="noopener">
              Projects page<span className="sr-only"> (new tab)</span>
            </a>
          </>
        )}
        {discovery === 'listing' && (
          <>
            <button
              type="button"
              onClick={() => runShortcut('Read the postcard')}
            >
              Read .postcard
            </button>
            {progress?.count === closeFriend && (
              <button
                type="button"
                onClick={() => runShortcut('Read the reply')}
              >
                Read .reply
              </button>
            )}
          </>
        )}
      </div>
      {progress && (
        <section className="companion-panel" aria-label="Terminal companion">
          {enabled && (
            <Hamster
              mood={mood}
              play={play}
              controls={controls}
              typed={typed}
              spoken={speech.partial?.text}
              duel={duel}
              counting={counting}
            />
          )}
          <div>
            <div className="terminal-choices">
              {!enabled ? (
                <button type="button" onClick={openCompanion}>
                  Open Hammy
                </button>
              ) : (
                <>
                  <span>
                    {progress.count === closeFriend
                      ? 'Close friend'
                      : progress.count >= familiar
                        ? 'Familiar'
                        : 'Getting acquainted'}{' '}
                    · {progress.count}/{closeFriend}
                  </span>
                  <button type="button" onClick={toggleSound}>
                    {speech.sound ? 'Mute Hammy' : 'Turn sound on'}
                  </button>
                  {progress.count === closeFriend && (
                    <button
                      type="button"
                      onClick={() => runShortcut('Pet Hammy')}
                    >
                      Pet Hammy
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      companion.leave();
                      focusPrompt();
                    }}
                  >
                    Close Hammy
                  </button>
                </>
              )}
              <button type="button" onClick={forget}>
                Forget discovery
              </button>
              {enabled && speech.partial && (
                <button
                  type="button"
                  onClick={() => {
                    speech.stop();
                    focusPrompt();
                  }}
                >
                  Show full reply
                </button>
              )}
            </div>
            {enabled && (
              <>
                {speech.failed && (
                  <p role="status">
                    Sound is unavailable. You can keep reading replies here.
                  </p>
                )}
                {progress.pending && (
                  <div className="terminal-choices">
                    <button
                      type="button"
                      onClick={() => runShortcut('Yes, please')}
                    >
                      Yes, please
                    </button>
                    <button
                      type="button"
                      onClick={() => runShortcut('No thanks')}
                    >
                      No thanks
                    </button>
                  </div>
                )}
                {progress.count === closeFriend && !progress.reply && (
                  <div className="terminal-choices">
                    {progress.hint ? (
                      <>
                        <span>Squeak? A clue in Projects.</span>
                        <button
                          type="button"
                          onClick={() =>
                            runShortcut(
                              progress.hint === 1
                                ? 'What’s wrong?'
                                : 'Another hint?',
                            )
                          }
                        >
                          {progress.hint === 1
                            ? 'What’s wrong?'
                            : 'Another hint?'}
                        </button>
                      </>
                    ) : null}
                    <button
                      type="button"
                      onClick={() =>
                        runShortcut(
                          progress.hint >= lastHint
                            ? 'Read the reply'
                            : progress.hint >= 3
                              ? 'Show hidden files'
                              : 'Browse projects',
                        )
                      }
                    >
                      {progress.hint >= lastHint
                        ? 'Read the letter'
                        : progress.hint >= 3
                          ? 'Reveal files'
                          : 'Revisit Projects'}
                    </button>
                  </div>
                )}
              </>
            )}
            {companion.temporary && (
              <p>
                Discovery storage is unavailable. Progress lasts for this page
                only.
              </p>
            )}
          </div>
        </section>
      )}
    </>
  );
}

/** Where to go after the project example */
export function ProjectActions({
  waiting,
  read,
  run,
  onTrace,
  onProject,
}: {
  /** A draft in the prompt keeps the example out of it. */
  waiting: boolean;
  /** The project file is the last thing that was read. */
  read: boolean;
  run: (command: string) => void;
  /** The desktop shows its own diagram. Without this, a page opens. */
  onTrace?: () => void;
  onProject?: () => void;
}) {
  return (
    <div className="terminal-choices">
      {waiting && (
        <>
          <span role="status">
            Your draft is still in the prompt. Choose Read project file to run
            the example separately.
          </span>
          <button type="button" onClick={() => run(demoCommand)}>
            Read project file
          </button>
        </>
      )}
      {read &&
        !waiting &&
        (onTrace ? (
          <button type="button" onClick={onTrace}>
            How this file is read
          </button>
        ) : (
          <a
            href={repository.architecture + '#reading-the-project-file'}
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
  );
}
