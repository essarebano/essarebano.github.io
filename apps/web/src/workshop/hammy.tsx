import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button } from '@portfolio/ui';
import sheetUrl from '../office/hamster/sheet.png';
import { useImage } from './office';
import {
  buildHammy,
  furColors,
  moods,
  sheet as sheetOf,
  spriteAt,
  stride,
  tellingAge,
  type Time,
} from './pieces';
import { Art, Pair, Side, Turn, useSeen, useStill } from './Stage';
import type { Step } from './turntable';

const { cell } = sheetOf;
/** Moods that are over in a moment, and how long to wait before the next one */
const once: Record<string, number> = {
  stir: 1200,
  startled: 2200,
  braced: 2600,
  sigh: 3200,
  wow: 2600,
  cross: 5200,
};
const ageAt = (mood: string, now: number, still: boolean) =>
  still ? (tellingAge[mood] ?? 0) : now % (once[mood] ?? Infinity);

/** His sprite for a mood, from the side that he shows */
function useSprite(
  mood: string,
  yaw: number,
  still: boolean,
  frameTime?: number,
) {
  const sheet = useImage(sheetUrl);
  return useCallback(
    (context: CanvasRenderingContext2D, now: number) => {
      if (!sheet) return;
      const [left, top, hop] = spriteAt(
        mood,
        frameTime ?? ageAt(mood, now, still),
        yaw,
      );
      context.drawImage(sheet, left, top, cell, cell, 0, -hop, cell, cell);
    },
    [sheet, mood, yaw, still, frameTime],
  );
}

export interface HammyArgs {
  mood: string;
  time: Time;
  step: Step;
}
/** Hammy in 3D and in 2D. Both turn together where the sheet has the sides. */
export function HammyPair(args: HammyArgs) {
  const still = useStill();
  return <HammyView {...args} playing={!still} />;
}
function HammyView({
  mood,
  time,
  step,
  playing,
  frameTime,
}: HammyArgs & { playing: boolean; frameTime?: number }) {
  const still = !playing && frameTime === undefined;
  // The sheet holds at most 24 sides, so smaller turns change nothing.
  const [side, setSide] = useState(0);
  const make = useMemo(
    () =>
      buildHammy({
        time,
        at: (now) => ({ mood, age: ageAt(mood, now, still) }),
      }),
    [mood, time, still],
  );
  const draw = useSprite(mood, (side * Math.PI) / 12, still, frameTime);
  return (
    <Pair>
      <Side title="Hammy in 3D">
        <Turn
          label={'Hammy as a 3D plush, mood: ' + mood}
          make={make}
          step={step}
          playing={playing}
          frameTime={frameTime}
          onYaw={(yaw) => setSide(Math.round((yaw * 12) / Math.PI))}
        />
      </Side>
      <Side title="Hammy in 2D">
        <Art
          label={'Hammy as a pixel sprite, mood: ' + mood}
          width={cell}
          height={cell}
          draw={draw}
          playing={playing && frameTime === undefined}
          fill={1}
        />
      </Side>
    </Pair>
  );
}

const gaits = [
  ['walk', 'Walk'],
  ['run', 'Trot'],
  ['sprint', 'Sprint'],
  ['carrySeeds', 'Full cheeks'],
] as const;

/** Both views show the same sample, even while the visitor turns the model. */
export function StrideStudy({ time, step }: Pick<HammyArgs, 'time' | 'step'>) {
  const [mood, setMood] = useState<(typeof gaits)[number][0]>('walk');
  const { frames, period } = useMemo(() => stride(mood), [mood]);
  const [index, setIndex] = useState(0);
  const still = useStill();
  const [playing, setPlaying] = useState(!still);
  const { place, seen } = useSeen<HTMLDivElement>();
  useEffect(() => {
    if (still) setPlaying(false);
  }, [still]);
  useEffect(() => {
    if (!seen || !playing) return;
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % frames.length),
      (4 * period) / frames.length,
    );
    return () => clearInterval(timer);
  }, [seen, playing, period, frames]);
  const show = (next: number) => {
    setPlaying(false);
    setIndex((next + frames.length) % frames.length);
  };
  const frame = frames[index];
  return (
    <div ref={place} className="shop-stride">
      <div className="shop-bar" role="group" aria-label="Gait">
        {gaits.map(([id, name]) => (
          <Button
            key={id}
            aria-pressed={id === mood}
            tone={id === mood ? 'primary' : 'neutral'}
            onClick={() => {
              setMood(id);
              setIndex(0);
            }}
          >
            {name}
          </Button>
        ))}
      </div>
      <HammyView
        mood={mood}
        time={time}
        step={step}
        frameTime={frame.time}
        playing={playing}
      />
      <div
        className="shop-bar"
        role="group"
        aria-label="Quarter-speed playback"
      >
        <Button tone="primary" onClick={() => setPlaying(!playing)}>
          {playing ? 'Pause' : 'Play'}
        </Button>
        <Button onClick={() => show(index - 1)}>Previous frame</Button>
        <Button onClick={() => show(index + 1)}>Next frame</Button>
      </div>
      <label className="shop-stride-slider">
        <span>
          Stride frame {index + 1} of {frames.length}
        </span>
        <input
          type="range"
          min="1"
          max={frames.length}
          value={index + 1}
          onChange={(event) => show(event.currentTarget.valueAsNumber - 1)}
        />
      </label>
      <span>
        ¼ speed ·{' '}
        {frame.grounded
          ? frame.grounded + ' paws on the ground'
          : 'All four paws in the air'}
      </span>
    </div>
  );
}

/** He fills only the middle of a cell, which leaves room for his hops. */
function Mood({ mood }: { mood: string }) {
  const still = useStill();
  const draw = useSprite(mood, 0, still);
  return (
    <li>
      <Art
        label={'Hammy, mood: ' + mood}
        width={cell}
        height={cell}
        draw={draw}
        playing={!still}
        fill={1}
      />
      <span>{mood}</span>
    </li>
  );
}
/** All of his moods next to each other */
export function MoodBoard() {
  return (
    <ul className="shop-grid">
      {moods.map((mood) => (
        <Mood key={mood} mood={mood} />
      ))}
    </ul>
  );
}
/** The sheet that the office draws him from */
export function SpriteSheet() {
  return (
    <div
      className="shop-sheet"
      tabIndex={0}
      role="region"
      aria-label="Sprite sheet"
    >
      <img
        src={sheetUrl}
        alt={`Hammy’s ${sheetOf.count} drawings, each ${cell} pixels wide, in rows of ${sheetOf.columns}`}
      />
    </div>
  );
}

/** The colors of his fur, eyes and paws */
export function Fur() {
  return <Swatches colors={furColors} />;
}
export function Swatches({ colors }: { colors: Record<string, string> }) {
  return (
    <ul className="shop-grid">
      {Object.entries(colors).map(([name, color]) => (
        <li key={name}>
          <div className="shop-swatch" style={{ background: color }} />
          <span>
            {name}
            <br />
            <code>{color}</code>
          </span>
        </li>
      ))}
    </ul>
  );
}
