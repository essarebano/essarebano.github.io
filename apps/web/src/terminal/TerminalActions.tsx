import type { useCompanion } from './useCompanion';
import type { FileResult } from './files';
import type { Mood } from './dialogue';
import { demoCommand } from '../portfolio/demo';

const faces: Record<Mood, string> = {
  calm: 'o.o',
  bright: '^.^',
  sleepy: '-.-',
  cozy: 'u.u',
  curious: 'o.O',
  delighted: '>w<',
};
interface Props {
  companion: ReturnType<typeof useCompanion>;
  runShortcut: (command: string) => void;
  openCompanion: () => void;
  toggleSound: () => void;
  forget: () => void;
  focusPrompt: () => void;
  discovery: FileResult['discovery'];
}
export function TerminalActions({
  companion,
  runShortcut,
  openCompanion,
  toggleSound,
  forget,
  focusPrompt,
  discovery,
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
            {progress?.count === 7 && (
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
          <div className="terminal-choices">
            {!enabled ? (
              <button type="button" onClick={openCompanion}>
                Open Dedenne
              </button>
            ) : (
              <>
                <span
                  className="companion-face"
                  data-mood={mood}
                  data-talking={speech.partial ? '' : undefined}
                  aria-hidden="true"
                >
                  (o){faces[mood]}(o)
                </span>
                <span>
                  {progress.count === 7
                    ? 'Close friend'
                    : progress.count >= 3
                      ? 'Familiar'
                      : 'Getting acquainted'}{' '}
                  · {progress.count}/7
                </span>
                <button
                  type="button"
                  aria-pressed={speech.sound}
                  onClick={toggleSound}
                >
                  Sound {speech.sound ? 'on' : 'off'}
                </button>
                {progress.count === 7 && (
                  <button
                    type="button"
                    onClick={() => runShortcut('Pet Dedenne')}
                  >
                    Pet Dedenne
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    companion.leave();
                    focusPrompt();
                  }}
                >
                  Standard mode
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
              {progress.count === 7 && !progress.reply && (
                <div className="terminal-choices">
                  {progress.hint ? (
                    <>
                      <span>Deh-neh? A clue in Projects.</span>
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
                        progress.hint >= 4
                          ? 'Read the reply'
                          : progress.hint >= 3
                            ? 'Show hidden files'
                            : 'Browse projects',
                      )
                    }
                  >
                    {progress.hint >= 4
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
        </section>
      )}
    </>
  );
}
