import { memo } from 'react';
import { cursorTurn, day, globe } from './globe';
import { PauseButton, Rows, useMotion } from './Motion';

const bedtime = 2600;

/** The turning globe. Decorative, so the words around it carry the meaning. */
export const Scene = memo(function Scene({
  play,
  hour,
  goodnight = false,
  typed = 0,
  controls = false,
}: {
  play: boolean;
  /** The visitor's local hour, with minutes as a fraction. */
  hour: number;
  goodnight?: boolean;
  typed?: number;
  controls?: boolean;
}) {
  const { time, figure, paused, setPaused } = useMotion(
    play,
    80,
    goodnight ? bedtime : undefined,
  );
  const rows = globe(
    goodnight
      ? {
          turn: cursorTurn,
          hour,
          // Without motion the lights are already out.
          goodnight: play ? Math.min(1, time / bedtime) : 1,
        }
      : { turn: (time / day) % 1, hour, typed },
  );
  return (
    <div className="scene" ref={figure}>
      <pre className="ascii globe" aria-hidden="true">
        <Rows rows={rows} />
      </pre>
      {controls && (
        <PauseButton
          paused={paused}
          setPaused={setPaused}
          resume="Spin"
          name="the globe"
        />
      )}
    </div>
  );
});
