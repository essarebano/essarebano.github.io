import type { ComponentProps, ReactNode } from 'react';

type ShortcutProps = Omit<ComponentProps<'button'>, 'children'> & {
  /** Usually an Icon. It is hidden from assistive technology. */
  icon: ReactNode;
  /** The name of the app, always visible. */
  label: string;
  /** What a press does to a window in the taskbar. Leave it out for a launcher. */
  action?: 'Open' | 'Focus' | 'Restore' | 'Minimize';
};

/** Use a text label for every app. Supply the action in the running app switcher. */
export function Shortcut({ icon, label, action, ...props }: ShortcutProps) {
  return (
    <button
      type="button"
      data-state={
        action &&
        (action === 'Open'
          ? 'closed'
          : action === 'Restore'
            ? 'minimized'
            : action === 'Minimize' || props['aria-current']
              ? 'active'
              : 'running')
      }
      className={`group flex cursor-pointer items-center border-0 text-ink bg-transparent focus-visible:outline-2 focus-visible:outline-focus ${action ? 'relative min-h-12 gap-1.5 px-2 pb-1.5 hover:bg-hover aria-current:bg-selected' : 'flex-col gap-2 p-1.5'}`}
      {...props}
    >
      <span
        aria-hidden="true"
        className={action ? 'size-8 shrink-0' : 'size-16'}
      >
        {icon}
        {action && action !== 'Open' && (
          <span
            className={`forced-color-adjust-none forced-colors:text-[ButtonText] absolute bottom-0.5 left-2 box-border h-1 w-8 border border-solid border-current ${action === 'Restore' ? '' : 'bg-current'}`}
          />
        )}
      </span>
      <span
        className={
          action
            ? 'app-label'
            : 'app-label bg-paper px-1.5 py-0.5 group-hover:bg-ink group-hover:text-paper group-focus-visible:bg-selected group-focus-visible:text-ink'
        }
      >
        {/* The icon and its mark show the state. Assistive technology also hears
            what a press does. */}
        {action && <span className="sr-only">{action} </span>}
        {label}
      </span>
    </button>
  );
}
