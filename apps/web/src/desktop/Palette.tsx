import { Button, Icon } from '@portfolio/ui';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import './palette.css';

export interface Command {
  group: string;
  label: string;
  /** What is already true, such as Open or Current. */
  note?: string;
  /** Makes the result a real link. */
  href?: string;
  newTab?: boolean;
  run?: () => void;
}

const mac = /^(Mac|iP)/.test(navigator.platform);

export function isPaletteKey(event: KeyboardEvent) {
  if (event.key.toLowerCase() !== 'k' || event.altKey || event.shiftKey)
    return false;
  if (event.metaKey) return !event.ctrlKey;
  // On a Mac, Ctrl+K in a text field deletes to the end of the line.
  return (
    event.ctrlKey &&
    !(
      mac &&
      event.target instanceof Element &&
      event.target.matches('input, textarea')
    )
  );
}

export function PaletteButton({
  open,
}: {
  /** Shows the palette. */
  open: () => void;
}) {
  return (
    <button
      type="button"
      className="action palette-button"
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K Meta+K"
      onClick={open}
    >
      <span className="palette-icon">
        <Icon name="search" />
      </span>
      <span className="palette-label">Commands</span>
      <kbd aria-hidden="true">{mac ? '⌘K' : 'Ctrl K'}</kbd>
    </button>
  );
}

/** A result has every typed word somewhere in its group, name or note. */
function search(commands: Command[], query: string) {
  const words = query.toLowerCase().split(/\s+/);
  return commands.filter(({ group, label, note = '' }) => {
    const text = [group, label, note].join(' ').toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

/** Focus stays in the field. The arrow keys move the selected result. */
export function Palette({
  commands,
  closed,
}: {
  /** Everything to choose from, in the order of its groups. */
  commands: Command[];
  /** Runs after a choice, Escape or Close. */
  closed: () => void;
}) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const option = (index: number) => id + index;
  const results = search(commands, query);
  const groups = [...new Set(results.map(({ group }) => group))];
  useLayoutEffect(() => dialog.current?.showModal(), []);
  useLayoutEffect(() => {
    document
      .getElementById(option(selected))
      ?.scrollIntoView({ block: 'nearest' });
  }, [selected, query]);

  // The close event comes later, when the shortcut may already ask again.
  function close() {
    dialog.current?.close();
    closed();
  }
  function choose({ run }: Command) {
    // Closing first returns focus, so a command that opens a window can move it.
    close();
    run?.();
  }

  return (
    <dialog
      ref={dialog}
      className="desk-dialog desk-palette"
      aria-label="Commands"
      onCancel={close}
      onClose={closed}
      onClick={(event) => {
        // The dialog itself is only hit through its backdrop or its edge.
        if (event.target === dialog.current) close();
      }}
    >
      <div className="palette-search">
        <input
          type="text"
          role="combobox"
          aria-label="Search commands"
          aria-autocomplete="list"
          aria-controls={id}
          aria-expanded={results.length > 0}
          aria-activedescendant={results.length ? option(selected) : undefined}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="go"
          placeholder="Apps, theme, decisions…"
          value={query}
          onChange={(event) => {
            setQuery(event.currentTarget.value);
            setSelected(0);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
            if (!step && event.key !== 'Enter') return;
            event.preventDefault();
            if (!results.length) return;
            if (step)
              setSelected((selected + step + results.length) % results.length);
            else document.getElementById(option(selected))?.click();
          }}
        />
        <Button onClick={close}>Close</Button>
      </div>
      <p role="status">
        {results.length === 0
          ? 'Nothing matches. Try an app name, “theme” or “decisions”.'
          : results.length + (results.length === 1 ? ' result' : ' results')}
      </p>
      <div
        role="listbox"
        id={id}
        aria-label="Commands"
        tabIndex={-1}
        hidden={!results.length}
        // Keep the keyboard, and a phone's on-screen one, with the field.
        onMouseDown={(event) => event.preventDefault()}
      >
        {groups.map((group) => (
          <div key={group} role="group" aria-label={group}>
            <p aria-hidden="true">{group}</p>
            {results.map((command, index) => {
              if (command.group !== group) return null;
              const props = {
                id: option(index),
                role: 'option',
                'aria-selected': index === selected,
                tabIndex: -1,
                onClick: () => choose(command),
                children: (
                  <>
                    {command.label}
                    {command.note && <span>{command.note}</span>}
                  </>
                ),
              };
              return command.href ? (
                <a
                  key={index}
                  {...props}
                  href={command.href}
                  target={command.newTab ? '_blank' : undefined}
                  rel={command.newTab ? 'noopener noreferrer' : undefined}
                />
              ) : (
                <div key={index} {...props} />
              );
            })}
          </div>
        ))}
      </div>
    </dialog>
  );
}
