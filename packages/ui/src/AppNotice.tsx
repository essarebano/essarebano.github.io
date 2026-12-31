import type { ReactNode } from 'react';

/** Keep the next useful action beside the explanation. */
export function AppNotice({
  title,
  children,
  urgent = false,
}: {
  /** What happened, in one short sentence. */
  title: string;
  /** What it means, and the next useful step. */
  children: ReactNode;
  /** A screen reader announces it at once. Only for a failure that stops the work. */
  urgent?: boolean;
}) {
  return (
    <div
      className="app-notice p-4 text-ink bg-paper"
      role={urgent ? 'alert' : 'status'}
    >
      <strong>{title}</strong>
      <div>{children}</div>
    </div>
  );
}
