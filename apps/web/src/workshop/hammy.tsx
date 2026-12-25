import { useCallback, useMemo, useState } from 'react';
import sheetUrl from '../office/hamster/sheet.png';
import { useImage } from './office';
import {
  buildHammy,
  furColors,
  moods,
  sheet as sheetOf,
  spriteAt,
  tellingAge,
  type Time,
} from './pieces';
import { Art, Pair, Side, Turn, useStill } from './Stage';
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
function useSprite(mood: string, yaw: number, still: boolean, trim = 0) {
  const sheet = useImage(sheetUrl);
  return useCallback(
    (context: CanvasRenderingContext2D, now: number) => {
      if (!sheet) return;
      const [left, top] = spriteAt(mood, ageAt(mood, now, still), yaw);
      context.drawImage(
        sheet,
        left,
        top,
        cell,
        cell,
        -trim,
        -trim * 1.4,
        cell,
        cell,
      );
    },
    [sheet, mood, yaw, still, trim],
  );
}

export interface HammyArgs {
  mood: string;
  time: Time;
  step: Step;
}
/** Hammy in 3D and in 2D. Both turn together where the sheet has the sides. */
export function HammyPair({ mood, time, step }: HammyArgs) {
  const still = useStill();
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
  const draw = useSprite(mood, (side * Math.PI) / 12, still);
  return (
    <Pair>
      <Side title="Hammy in 3D">
        <Turn
          label={'Hammy as a 3D plush, mood: ' + mood}
          make={make}
          step={step}
          playing={!still}
          onYaw={(yaw) => setSide(Math.round((yaw * 12) / Math.PI))}
        />
      </Side>
      <Side title="Hammy in 2D">
        <Art
          label={'Hammy as a pixel sprite, mood: ' + mood}
          width={cell}
          height={cell}
          draw={draw}
          playing={!still}
          fill={1}
        />
      </Side>
    </Pair>
  );
}

/** He fills only the middle of a cell, which leaves room for his hops. */
const margin = Math.round(cell * 0.18);
function Mood({ mood }: { mood: string }) {
  const still = useStill();
  const draw = useSprite(mood, 0, still, margin);
  return (
    <li>
      <Art
        label={'Hammy, mood: ' + mood}
        width={cell - 2 * margin}
        height={cell - 2 * margin}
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
