import type { useCompanion } from './useCompanion';
import type { FileResult } from './files';
interface Props {
  companion: ReturnType<typeof useCompanion>;
  runShortcut: (command: string) => void;
  openCompanion: () => void;
  forget: () => void;
  discovery: FileResult['discovery'];
}
export function TerminalActions({
  companion,
  runShortcut,
  openCompanion,
  forget,
  discovery,
}: Props) {
  const { progress, enabled, speech } = companion;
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
                  onClick={() =>
                    speech.sound ? speech.mute() : speech.enable()
                  }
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
                <button type="button" onClick={companion.leave}>
                  Standard mode
                </button>
              </>
            )}
            <button type="button" onClick={forget}>
              Forget discovery
            </button>
          </div>
          {enabled && (
            <>
              {speech.failed && (
                <p role="status">
                  Sound is unavailable. You can keep reading replies here.
                </p>
              )}
              {speech.partial && (
                <button type="button" onClick={speech.stop}>
                  Show full reply
                </button>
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
