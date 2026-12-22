import { memo } from 'react';
import { beat, count, hands, reveal, settled, type Duel } from './hands-art';
import { Rows, useMotion } from './Motion';

/** Two hands count to three and throw. The words wait for the hands. */
export const Hands = memo(function Hands({
  duel,
  play,
  text,
}: {
  duel: Duel;
  play: boolean;
  text?: string;
}) {
  // It stops within five seconds, so it needs no pause button.
  const end = settled(duel);
  const { time, figure } = useMotion(play, 40, end);
  const now = play ? Math.min(time, end) : end;
  const counting = duel.mine !== undefined && now < reveal;
  return (
    <>
      <div className="scene" ref={figure}>
        <pre className="ascii hands" aria-hidden="true">
          <Rows rows={hands(duel, now)} />
        </pre>
        <div className="players" aria-hidden="true">
          <span>You</span>
          <span>Terminal</span>
        </div>
      </div>
      <span>
        {counting && (
          <span aria-hidden="true">{count[Math.floor(now / beat)]}</span>
        )}
        {/* Stays mounted, so the live log reads the result once. */}
        <span className={counting ? 'sr-only' : undefined}>{text}</span>
      </span>
    </>
  );
});
