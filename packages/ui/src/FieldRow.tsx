import type { ReactElement } from 'react';

/** Wrap a single native control so its visible label is also its accessible name. */
export function FieldRow({
  label,
  children,
}: {
  /** The visible text, which is also the accessible name of the control. */
  label: string;
  /** One native control, such as an input or a select. */
  children: ReactElement;
}) {
  return (
    <label className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-0 border-b border-solid border-ink py-1 font-semibold text-ink">
      <span>{label}</span>
      {children}
    </label>
  );
}
