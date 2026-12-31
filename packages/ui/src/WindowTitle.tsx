import type { ComponentProps } from 'react';
interface Props {
  /** The name of the window. It is also part of the name of each button. */
  title: string;
  /** Whether this is the window in front. */
  active: boolean;
  /** Turns Maximize into Restore, and takes the title out of the tab order. */
  maximized?: boolean;
  /** Attributes and handlers for a title that moves the window. Without them the title is plain text. */
  move?: ComponentProps<'button'>;
  /** Maximizes the window, or restores its size. Leave it out when the size is fixed. */
  maximize?: () => void;
  /** Leave it out when Home takes its place. */
  minimize?: () => void;
  /** Every window can close. */
  close: () => void;
}

// Drawn on the pixel grid, because fonts disagree about these signs.
const glyphs = {
  minimize: 'M0 10h12v2H0z',
  maximize: 'M0 0h12v12H0zM2 4v6h8V4z',
  restore: 'M4 0h8v8h-2V4H4zM0 4v8h8V4zM2 7h4v3H2z',
  close:
    'M0 0h2v2H0zM10 0h2v2h-2zM2 2h2v2H2zM8 2h2v2H8zM4 4h4v4H4zM2 8h2v2H2zM8 8h2v2H8zM0 10h2v2H0zM10 10h2v2h-2z',
};
function Glyph({ name }: { name: keyof typeof glyphs }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" fillRule="evenodd">
      <path d={glyphs[name]} />
    </svg>
  );
}

/** Omit geometry actions on a fixed window and minimize when Home serves that purpose. */
export function WindowTitle({
  title,
  active,
  move,
  minimize,
  maximize,
  maximized,
  close,
}: Props) {
  return (
    <header className="desk-title" data-active={active || undefined}>
      {move ? (
        // Stay clickable when maximized so the title still selects its window.
        <button
          aria-label={'Move ' + title}
          aria-disabled={maximized || undefined}
          tabIndex={maximized ? -1 : undefined}
          {...move}
        >
          {title}
        </button>
      ) : (
        <strong>{title}</strong>
      )}
      {minimize && (
        <button aria-label={'Minimize ' + title} onClick={minimize}>
          <Glyph name="minimize" />
        </button>
      )}
      {maximize && (
        <button
          aria-label={
            maximized ? 'Restore ' + title + ' size' : 'Maximize ' + title
          }
          onClick={maximize}
        >
          <Glyph name={maximized ? 'restore' : 'maximize'} />
        </button>
      )}
      <button aria-label={'Close ' + title} onClick={close}>
        <Glyph name="close" />
      </button>
    </header>
  );
}
