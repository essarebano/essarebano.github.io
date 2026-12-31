import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { reducedMotion } from '../media';
import Terminal from './Terminal';

async function openTerminal() {
  let firstVisit = true;
  try {
    firstVisit = !sessionStorage.getItem('essa-session');
    sessionStorage.setItem('essa-session', 'open');
  } catch {
    // Storage can be unavailable in private browsing.
  }

  if (firstVisit && !reducedMotion.matches) {
    const delay = (ms: number) =>
      new Promise<void>((resolve) => setTimeout(resolve, ms));
    const fontReady = document.fonts.load('16px "Fira Code"').catch(() => {});
    await Promise.all([delay(650), Promise.race([fontReady, delay(1500)])]);
  }

  const root = document.getElementById('root');
  if (!root) throw new Error('The terminal root is missing.');

  createRoot(root).render(
    <StrictMode>
      <Terminal
        demoRequest={
          new URLSearchParams(location.search).get('demo') === 'project' ? 1 : 0
        }
      />
    </StrictMode>,
  );
}

openTerminal();
