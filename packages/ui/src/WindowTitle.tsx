import type { ComponentProps } from 'react';
interface Props {
  title: string;
  active: boolean;
  maximized?: boolean;
  move?: ComponentProps<'button'>;
  maximize?: () => void;
  minimize?: () => void;
  close: () => void;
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
          <span aria-hidden="true">−</span>
        </button>
      )}
      {maximize && (
        <button
          aria-label={
            maximized ? 'Restore ' + title + ' size' : 'Maximize ' + title
          }
          onClick={maximize}
        >
          <span aria-hidden="true">{maximized ? '❐' : '□'}</span>
        </button>
      )}
      <button aria-label={'Close ' + title} onClick={close}>
        <span aria-hidden="true">×</span>
      </button>
    </header>
  );
}
