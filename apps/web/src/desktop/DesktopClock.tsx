import { useEffect, useState } from 'react';

const minute = 60_000;
const localDateTime = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export function DesktopClock() {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const nextMinute = now + minute - (now % minute);
    const timeout = window.setTimeout(
      refresh,
      Math.max(0, nextMinute - Date.now()),
    );
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [now]);

  return (
    <time className="desk-date" dateTime={new Date(now).toISOString()}>
      {localDateTime.format(now)}
    </time>
  );
}
