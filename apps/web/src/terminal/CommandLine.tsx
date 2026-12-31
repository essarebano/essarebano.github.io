import type { KeyboardEventHandler } from 'react';
import { demoCommand } from '../portfolio/demo';
import { DemoCommand } from '../portfolio/DemoCommand';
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
  handleKeys: KeyboardEventHandler<HTMLInputElement>;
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
          data-ink={input && input !== demoCommand ? '' : undefined}
        >
          {input && input !== demoCommand && (
            <span className="command-ink" aria-hidden="true">
              <Highlight line={input} known={known} />
              <span className="ghost">{ghost}</span>
            </span>
          )}
          <input
            ref={inputRef}
            id="command"
            data-initial-focus={demo ? undefined : ''}
            name="command"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            maxLength={160}
            placeholder="Ask or type a command"
            value={input}
            onChange={(event) => edit(event.target.value)}
            onKeyDown={handleKeys}
          />
          {input === demoCommand && (
            <span className="command-preview" aria-hidden="true">
              <DemoCommand />
            </span>
          )}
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
