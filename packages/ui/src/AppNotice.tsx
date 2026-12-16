import type { ReactNode } from 'react';

/** Keep the next useful action beside the explanation. */
export function AppNotice({
  title,
  children,
  urgent = false,
}: {
  title: string;
  children: ReactNode;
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
