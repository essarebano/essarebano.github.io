import { useEffect, useState } from 'react';

const second = 1000;
const minute = 60 * second;
const localDateTime = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

type Countdown = { deadline: number } | { paused: number };

export function DesktopClock() {
  const [now, setNow] = useState(Date.now);
  const [open, setOpen] = useState(false);
  const [minutes, setMinutes] = useState('5');
  const [countdown, setCountdown] = useState<Countdown>();
  const deadline =
    countdown && 'deadline' in countdown ? countdown.deadline : undefined;
  const remaining =
    countdown &&
    ('paused' in countdown
      ? countdown.paused
      : Math.max(0, countdown.deadline - now));
  const active = remaining !== undefined && remaining > 0;
  const running = deadline !== undefined && active;
  const completed = remaining === 0;
  const tick = running ? second : minute;

  useEffect(() => {
    const refresh = () => {
      const current = Date.now();
      setNow(current);
      if (deadline !== undefined && deadline <= current) {
        setCountdown((previous) =>
          previous && 'deadline' in previous && previous.deadline === deadline
            ? { paused: 0 }
            : previous,
        );
      }
    };
    const nextTick = now + tick - (now % tick);
    const nextUpdate = running ? Math.min(nextTick, deadline) : nextTick;
    const timeout = window.setTimeout(
      refresh,
      Math.max(0, nextUpdate - Date.now()),
    );
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [deadline, now, running, tick]);

  const secondsLeft = Math.ceil((remaining ?? 0) / second);
  const display =
    Math.floor(secondsLeft / 60) +
    ':' +
    String(secondsLeft % 60).padStart(2, '0');

  function toggleCountdown() {
    const current = Date.now();
    setNow(current);
    if (running) {
      setCountdown({ paused: Math.max(0, deadline - current) });
    } else {
      setCountdown({
        deadline: current + (active ? remaining : Number(minutes) * minute),
      });
    }
  }

  return (
    <>
      <time className="desk-date" dateTime={new Date(now).toISOString()}>
        {localDateTime.format(now)}
      </time>
      <button
        type="button"
        aria-controls="desktop-timer"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        Timer
        {!open && countdown && (
          <span aria-hidden="true"> {completed ? 'done' : display}</span>
        )}
      </button>
      <form
        id="desktop-timer"
        className="desk-timer"
        hidden={!open}
        onSubmit={(event) => {
          event.preventDefault();
          toggleCountdown();
        }}
      >
        <label>
          Minutes
          <input
            type="number"
            min="1"
            max="120"
            required
            readOnly={active}
            value={minutes}
            onChange={(event) => setMinutes(event.currentTarget.value)}
          />
        </label>
        <button type="submit">
          {running ? 'Pause' : active ? 'Resume' : 'Start'}
        </button>
        <button type="button" onClick={() => setCountdown(undefined)}>
          Reset
        </button>
        {countdown && (
          <span role="timer" aria-label="Time remaining">
            {display}
          </span>
        )}
      </form>
      <span
        className={open && completed ? 'desk-timer-status' : 'sr-only'}
        role="status"
      >
        {completed ? 'Time is up.' : ''}
      </span>
    </>
  );
}
