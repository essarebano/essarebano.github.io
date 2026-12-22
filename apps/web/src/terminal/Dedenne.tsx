import { memo, useState } from 'react';
import { blend, dedenne, lips, pose, telling } from './dedenne-art';
import type { Mood } from './dialogue';
import { PauseButton, Rows, useMotion } from './Motion';

const settle = 320;

/** Dedenne's face. It blinks, looks at what you type and speaks each letter. */
export const Dedenne = memo(function Dedenne({
  mood,
  play = false,
  spoken,
  typed = 0,
  controls = false,
}: {
  mood: Mood;
  play?: boolean;
  /** The part of a reply shown so far, while one is being spoken. */
  spoken?: string;
  /** Letters in the prompt. */
  typed?: number;
  controls?: boolean;
}) {
  const { time, figure, running, paused, setPaused } = useMotion(play, 80);
  const [change, setChange] = useState({ mood, since: 0, from: pose(mood, 0) });
  const age = time - change.since;
  if (change.mood !== mood)
    setChange({
      mood,
      since: time,
      // A paused face switches at once, so it has nothing to melt from later.
      from: running ? pose(change.mood, age) : pose(mood, telling[mood]),
    });

  // A still face shows the most telling moment of its mood. Pausing holds the
  // current one until the mood changes.
  const frozen = !play || (!running && age < settle);
  const now = frozen ? telling[mood] : age;
  const face = frozen
    ? pose(mood, now)
    : blend(change.from, pose(mood, now), age / settle);
  if (typed) {
    face.gazeX = Math.min(1, typed / 24 - 0.9);
    face.gazeY = 0.9;
  }
  if (spoken !== undefined && running) face.mouth = lips(spoken) * 0.9;
  return (
    <div className="scene" ref={figure}>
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
