import type { KeyboardEventHandler } from 'react';
import { Highlight, Prompt } from './Output';
import type { usePrompt } from './usePrompt';

/** The line to type in, with its suggestion and completions */
export function CommandLine({
  prompt,
  cwd,
  user,
  known,
  demo,
  run,
  handleKeys,
  companion = false,
}: {
  prompt: Pick<
    ReturnType<typeof usePrompt>,
    'input' | 'ghost' | 'menu' | 'edit' | 'inputRef' | 'runRef' | 'fieldRef'
  >;
  cwd: string;
  user: string;
  /** Terminal knows the command in the prompt. */
  known: boolean;
  /** The project example is open, and its page decides what has focus. */
  demo: boolean;
  run: (line: string) => void;
  handleKeys: KeyboardEventHandler<HTMLTextAreaElement>;
  companion?: boolean;
}) {
  const { input, ghost, menu, edit, inputRef, runRef, fieldRef } = prompt;
  return (
    <>
      <form
        className="command-line"
        onSubmit={(event) => {
          event.preventDefault();
          run(input);
        }}
      >
        <label htmlFor="command">
          <Prompt cwd={cwd} user={user} companion={companion} />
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
            data-initial-focus={demo ? undefined : ''}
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
              if (/^insert(LineBreak|Paragraph)$/.test(inputType)) run(input);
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
    </>
  );
}
