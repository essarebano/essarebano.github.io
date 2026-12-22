import { memo, useState } from 'react';
import {
  blend,
  dedenne,
  duelPose,
  lips,
  pose,
  telling,
  type Pose,
} from './dedenne-art';
import type { Mood } from './dialogue';
import { reveal, settled, yourHand, type Duel } from './hands-art';
import { PauseButton, Rows, useMotion } from './Motion';

const settle = 320;

/** What Dedenne is doing, which decides the drawing. */
interface Act {
  mood: Mood;
  duel?: Duel;
  counting: boolean;
}
const act = ({ mood, duel, counting }: Act, age: number): Pose =>
  duel ? duelPose(duel, counting, mood, age) : pose(mood, age);
/** The moment to show when nothing moves. */
const still = ({ mood, duel }: Act) =>
  duel ? (duel.mine ? 1100 : 0) : telling[mood];

/** Dedenne's face. It blinks, looks at what you type and speaks each letter. */
export const Dedenne = memo(function Dedenne({
  mood,
  play = false,
  spoken,
  typed = 0,
  controls = false,
  duel,
  counting = false,
}: {
  mood: Mood;
  play?: boolean;
  /** The part of a reply shown so far, while one is being spoken. */
  spoken?: string;
  /** Letters in the prompt. */
  typed?: number;
  controls?: boolean;
  /** A throw of rock paper scissors, with the visitor's hand beside it. */
  duel?: Duel;
  /** Whether Dedenne is still counting down to the throw. */
  counting?: boolean;
}) {
  const { time, figure, running, paused, setPaused } = useMotion(play, 80);
  const [change, setChange] = useState(() => {
    const now = { mood, duel, counting };
    return { ...now, since: 0, from: act(now, 0) };
  });
  const age = time - change.since;
  const next = { mood, duel, counting };
  if (
    change.mood !== mood ||
    change.duel !== duel ||
    change.counting !== counting
  )
    setChange({
      ...next,
      since: time,
      // A paused face switches at once, so it has nothing to melt from later.
      from: running ? act(change, age) : act(next, still(next)),
    });

  // A still face shows the most telling moment of its mood. Pausing holds the
  // current one until the mood changes.
  const frozen = !play || (!running && age < settle);
  const now = frozen ? still(next) : age;
  const face = frozen
    ? act(next, now)
    : blend(change.from, act(next, now), age / settle);
  if (typed && !duel) {
    face.gazeX = Math.min(1, typed / 24 - 0.9);
    face.gazeY = 0.9;
  }
  if (spoken !== undefined && running) face.mouth = lips(spoken) * 0.9;
  return (
    <div className={duel ? 'scene duel' : 'scene'} ref={figure}>
      {duel && (
        <pre className="ascii hands" aria-hidden="true">
          <Rows
            rows={yourHand(
              duel,
              frozen
                ? settled(duel)
                : counting
                  ? age % reveal
                  : duel.mine
                    ? reveal + age
                    : age,
            )}
          />
        </pre>
      )}
      <pre className="ascii dedenne" data-mood={mood} aria-hidden="true">
        <Rows rows={dedenne(face, now)} />
      </pre>
      {controls && (
        <PauseButton
          paused={paused}
          setPaused={setPaused}
          resume="Play"
          name="Dedenne"
        />
      )}
    </div>
  );
});
