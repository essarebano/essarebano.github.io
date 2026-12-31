import { useId, useRef, type FocusEvent, type ReactNode } from 'react';

/** One choice from a few. The pressed button is ticked. */
export function MenuOptions<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  /** The heading above the options, which names the group. */
  label: string;
  /** Each choice as its value and the text to show. */
  options: readonly (readonly [value: T, label: string])[];
  /** The value of the current choice. */
  value: T;
  /** Gets the value that was pressed, also when it is the current one. */
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div role="group" className="menu-options" aria-labelledby={id}>
      <p id={id}>{label}</p>
      {options.map(([option, text]) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/** A native disclosure for links and actions. Tab moves through items, Escape dismisses. */
export function Menu({
  label,
  icon,
  children,
}: {
  /** The accessible name of the trigger, and its text when there is no icon. */
  label: string;
  /** Takes the place of the text on the trigger. It can be a picture or other words. */
  icon?: ReactNode;
  /** Links, buttons, text or MenuOptions. Pressing a link or button closes the menu. */
  children: ReactNode;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  function dismissOnExit(event: FocusEvent) {
    const next = event.relatedTarget;
    if (
      next instanceof Node &&
      next !== trigger.current &&
      !panel.current?.contains(next) &&
      panel.current?.matches(':popover-open')
    ) {
      panel.current.hidePopover();
    }
  }
  return (
    <>
      <button
        type="button"
        className="menu-trigger"
        ref={trigger}
        popoverTarget={id}
        onBlur={dismissOnExit}
        aria-label={label}
      >
        {icon ?? label}
      </button>
      <div
        className="menu-panel"
        id={id}
        ref={panel}
        popover="auto"
        onBeforeToggle={(event) => {
          const rect = trigger.current?.getBoundingClientRect();
          if (!rect || event.newState !== 'open') return;
          event.currentTarget.style.setProperty(
            '--trigger-left',
            rect.left + 'px',
          );
          event.currentTarget.style.top = rect.bottom + 'px';
        }}
        onClick={(event) => {
          if (
            event.target instanceof Element &&
            event.target.closest('a,button')
          )
            event.currentTarget.hidePopover();
        }}
        onBlur={dismissOnExit}
      >
        {children}
      </div>
    </>
  );
}
