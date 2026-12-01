import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

async function openTerminal() {
  let firstVisit = true;
  try {
    firstVisit = !sessionStorage.getItem('essa-session');
    sessionStorage.setItem('essa-session', 'open');
  } catch {
    // Storage can be unavailable in private browsing.
  }

  if (firstVisit && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const fontReady = document.fonts.load('16px "Fira Code"').catch(() => {});
    await Promise.all([delay(650), Promise.race([fontReady, delay(1500)])]);
  }

  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

openTerminal();
