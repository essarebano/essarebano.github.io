import { useId, useRef, type FocusEvent, type ReactNode } from 'react';

/** A native disclosure for links and actions. Tab moves through items, Escape dismisses. */
export function Menu({
  label,
  icon,
  children,
}: {
  label: string;
  icon?: ReactNode;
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
