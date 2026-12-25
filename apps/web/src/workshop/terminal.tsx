import type { ReactNode } from 'react';
import '../index.css';
import '../terminal/terminal.css';
import type { Theme } from '../terminal/themes';
import './workshop.css';

/** The colors and letters that Terminal gives its drawings */
export function TerminalPane({
  theme,
  children,
}: {
  theme: Theme;
  children: ReactNode;
}) {
  return (
    <div className="shop-terminal" data-terminal-theme={theme}>
      {children}
    </div>
  );
}
