import { Button } from '@portfolio/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  blow,
  buildPiece,
  cardSize,
  collection,
  createRoom,
  drawCard,
  drawMap,
  drawPiece,
  drawRace,
  drawRacer,
  drawScene,
  icon,
  iconNames,
  landscape,
  launchChair,
  mapSize,
  newState,
  pieces,
  raceScene,
  raceSize,
  racerSize,
  roomSize,
  sunbath,
  type OfficeState,
  type PieceId,
  type Racer,
  type RoadMap,
  type Scene,
  type Time,
} from './pieces';
import { Art, Pair, Side, Turn, useSeen, useStill } from './Stage';
import type { Step } from './turntable';
import coastUrl from '../desktop/coast.svg?no-inline';
import morningUrl from '../desktop/still/morning.png';
import dayUrl from '../desktop/still/day.png';
import sunsetUrl from '../desktop/still/sunset.png';
import nightUrl from '../desktop/still/night.png';
import cloudsUrl from '../office/clouds.svg?no-inline';
import portraitUrl from '../office/hamster/portrait.png';
import sheetUrl from '../office/hamster/sheet.png';

export const times = ['morning', 'day', 'sunset', 'night'] as const;
export const channels = [
  'off',
  'news',
  'reality',
  'series',
  'movie',
  'game',
] as const;

/** One image, loaded once */
export function useImage(url: string) {
  const [image, setImage] = useState<HTMLImageElement>();
  useEffect(() => {
    const next = new Image();
    let gone = false;
    next.onload = () => {
      if (!gone) setImage(next);
    };
    next.src = url;
    return () => {
      gone = true;
    };
  }, [url]);
  return image;
}

/** The pixels that a piece covers in the room */
function cropOf(context: CanvasRenderingContext2D) {
  const { width, height } = roomSize;
  const { data } = context.getImageData(0, 0, width, height);
  let [l, t, r, b] = [width, height, 0, 0];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (!data[4 * (y * width + x) + 3]) continue;
      l = Math.min(l, x);
      r = Math.max(r, x);
      t = Math.min(t, y);
      b = Math.max(b, y);
    }
  if (r < l) return { x: 0, y: 0, width: 1, height: 1 };
  return { x: l - 3, y: t - 3, width: r - l + 7, height: b - t + 7 };
}

interface PieceArgs {
  piece: PieceId;
  time: Time;
  /** For a piece that does something */
  on: boolean;
  /** What the TV shows */
  channel?: (typeof channels)[number];
  step: Step;
}

/** One piece of the office, in 3D on a turntable and in 2D beside it */
export function OfficePiece({
  piece,
  time: asked,
  on,
  channel = 'series',
  step,
}: PieceArgs) {
  const still = useStill();
  const about = pieces[piece];
  const time = about.time ?? asked;
  const sheet = useImage(sheetUrl);
  const [fluffed, setFluffed] = useState(0);
  // The turntable and the drawing share one state, as they do on the site.
  const state = useMemo(() => {
    const next = newState({ time, still });
    if (about.channel) next.channel = channel;
    if (!about.act || fluffed) about.on?.(next, on, performance.now());
    return next;
  }, [about, time, still, channel, on, fluffed]);
  const make = useMemo(() => buildPiece(piece, state), [piece, state]);

  const [scratch] = useState(() => {
    const canvas = document.createElement('canvas');
    canvas.width = roomSize.width;
    canvas.height = roomSize.height;
    return canvas.getContext('2d', { willReadFrequently: true })!;
  });
  const crop = useMemo(() => {
    const first = newState({ time, still: true });
    if (about.channel) first.channel = 'news';
    drawPiece(piece, scratch, first, 0, sheet);
    const box = cropOf(scratch);
    // Fluffed pillows hop above the couch, and the fan sweeps to both sides.
    if (piece === 'couch') {
      box.y -= 12;
      box.height += 12;
    }
    if (piece === 'fan') {
      box.x -= 12;
      box.width += 24;
    }
    if (piece === 'door') {
      box.x -= 14;
      box.width += 28;
      box.height += 14;
    }
    return box;
  }, [piece, scratch, sheet, time, about]);
  const draw = useCallback(
    (context: CanvasRenderingContext2D, now: number) => {
      drawPiece(piece, scratch, state, now, sheet);
      context.drawImage(scratch.canvas, -crop.x, -crop.y);
    },
    [piece, scratch, state, sheet, crop],
  );
  const { name, act } = about;
  return (
    <>
      <Pair>
        <Side title={name + ' in 3D'}>
          <Turn
            label={name + ' as a 3D model'}
            make={make}
            step={step}
            playing={!still}
          />
        </Side>
        <Side title={name + ' in 2D'}>
          <Art
            label={name + ' as a pixel drawing'}
            width={crop.width}
            height={crop.height}
            draw={draw}
            playing={!still}
          />
        </Side>
      </Pair>
      {act && (
        <div className="shop-bar">
          <Button disabled={still} onClick={() => setFluffed(fluffed + 1)}>
            {act}
          </Button>
        </div>
      )}
    </>
  );
}

export const airs = ['still', 'aircon', 'fan'] as const;
interface RoomArgs {
  view: '2d' | '3d';
  time: Time;
  lamps: boolean;
  sunbathe?: boolean;
  /** What moves the air */
  air: (typeof airs)[number];
}
/** The whole office, as visitors see it */
export function OfficeRoom({ view, time, lamps, air, sunbathe }: RoomArgs) {
  const still = useStill();
  const { place, seen } = useSeen<HTMLDivElement>();
  const room = useRef<ReturnType<typeof createRoom>>(undefined);
  const office = useRef<OfficeState>(undefined);
  const [flying, setFlying] = useState(false);
  useEffect(() => {
    if (!seen) return;
    const state = newState({ time, on: lamps, still });
    state.channel =
      { morning: 'news', day: 'series' }[time as string] ?? 'game';
    if (air !== 'still') blow(state, air);
    if (sunbathe) sunbath(state);
    office.current = state;
    const made = createRoom(place.current!, state, view);
    room.current = made;
    return () => {
      made.dispose();
      setFlying(false);
    };
  }, [place, seen, view, time, lamps, air, still, sunbathe]);
  useEffect(() => {
    if (!flying) return;
    const state = office.current!;
    const timer = setTimeout(() => {
      state.motion = null;
      room.current?.restChair();
      setFlying(false);
    }, launchChair(state));
    return () => clearTimeout(timer);
  }, [flying]);
  return (
    <>
      <div
        ref={place}
        className="shop-stage shop-room"
        role="img"
        aria-label={`The whole office in ${view.toUpperCase()}, ${time}`}
      />
      <div className="shop-bar" role="group" aria-label="Room">
        <Button onClick={() => room.current?.rotate(-1)}>Turn left</Button>
        <Button onClick={() => room.current?.rotate(1)}>Turn right</Button>
        <Button onClick={() => room.current?.recenter()}>Reset view</Button>
        {sunbathe ? (
          <Button
            onClick={() => {
              if (!office.current) return;
              sunbath(office.current);
              room.current?.refresh();
            }}
          >
            Replay sunbath
          </Button>
        ) : (
          <Button disabled={still || flying} onClick={() => setFlying(true)}>
            Launch the chair
          </Button>
        )}
      </div>
    </>
  );
}

const cardArt = collection.map(
  (_, index) => (context: CanvasRenderingContext2D) => drawCard(index, context),
);
/** Everything on the shelves of the hobby cabinet */
export function Collection({ shelf }: { shelf: string }) {
  return (
    <ul className="shop-grid" data-tall>
      {collection.map(
        ({ title, text, shelf: on }, index) =>
          on === shelf && (
            <li key={title}>
              <Art
                label={title}
                {...cardSize}
                draw={cardArt[index]}
                playing={false}
                fill={1}
              />
              <span>
                <strong>{title}</strong>
                <br />
                {text}
              </span>
            </li>
          ),
      )}
    </ul>
  );
}
export const shelfNames = [...new Set(collection.map(({ shelf }) => shelf))];

/** The game on the TV, playing by itself */
export function Race() {
  const still = useStill();
  const draw = useCallback(
    (context: CanvasRenderingContext2D, now: number) =>
      drawRace(context, still ? 4000 : now),
    [still],
  );
  return (
    <Art
      label="A racing game seen from behind a red car"
      {...raceSize}
      draw={draw}
      playing={!still}
      fill={1}
    />
  );
}

/** One vehicle of the racing game, from the model that the race draws */
export function RaceVehicle(props: Racer) {
  const { racer, color, view, side, turn, spin, time, empty } = props;
  const still = useStill();
  const draw = useCallback(
    (context: CanvasRenderingContext2D, now: number) =>
      drawRacer(context, still ? 4000 : now, {
        racer,
        color,
        view,
        side,
        // Once around in eight seconds
        turn: spin && !still ? turn + now * 0.045 : turn,
        time,
        empty,
      }),
    [racer, color, view, side, turn, spin, time, empty, still],
  );
  return (
    <Art
      label={`${racer}, from the racing game`}
      {...racerSize}
      draw={draw}
      playing={!still && (spin || racer === 'Hammy')}
    />
  );
}

/** One moment of the racing game, from the race itself */
export function RaceRoad({ sight, area, weather, hearts, time, view }: Scene) {
  const still = useStill();
  const race = useMemo(
    () => raceScene({ sight, area, weather, hearts }),
    [sight, area, weather, hearts],
  );
  const draw = useCallback(
    (context: CanvasRenderingContext2D, now: number) =>
      drawScene(context, still ? 4000 : now, race, { time, view }),
    [race, time, view, still],
  );
  return (
    <Art
      label={`The racing game: ${sight}, ${area}`}
      {...raceSize}
      draw={draw}
      playing={!still}
      fill={1}
    />
  );
}

/** The map in the corner of the racing game */
export function RaceMap({ area, sign, away, rival }: RoadMap) {
  const draw = useCallback(
    (context: CanvasRenderingContext2D) =>
      drawMap(context, { area, sign, away, rival }),
    [area, sign, away, rival],
  );
  return (
    <Art
      label={`The map of the racing game: ${sign} ahead, ${area}`}
      {...mapSize}
      draw={draw}
      playing={false}
    />
  );
}

/** The pixel icons of the office's own buttons */
export function OfficeIcons() {
  return (
    <ul className="shop-grid">
      {iconNames.map((name) => (
        <li key={name}>
          <div
            className="shop-stage shop-icon"
            // Drawn by icons.js from a fixed list, with no outside text.
            dangerouslySetInnerHTML={{ __html: icon(name) }}
          />
          <span>{name}</span>
        </li>
      ))}
    </ul>
  );
}

/** The two snapshots on the corkboard, and the pictures around the room */
export function Backdrops() {
  const night = useRef<HTMLCanvasElement>(null);
  const evening = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    landscape(night.current!, true);
    landscape(evening.current!, false);
  }, []);
  return (
    <div className="shop-pair shop-backdrops">
      <Side title="Blue hour">
        <canvas
          ref={night}
          role="img"
          aria-label="Hills under a crescent moon"
        />
      </Side>
      <Side title="Last light">
        <canvas ref={evening} role="img" aria-label="Hills at sunset" />
      </Side>
      <Side title="Behind login in the morning">
        <img src={morningUrl} alt="Makati under a low sun" />
      </Side>
      <Side title="Behind login in the afternoon">
        <img src={dayUrl} alt="Makati under a blue sky" />
      </Side>
      <Side title="Behind login at sunset">
        <img src={sunsetUrl} alt="Makati under a pink sky" />
      </Side>
      <Side title="Behind login at night">
        <img src={nightUrl} alt="Makati with lit windows" />
      </Side>
      <Side title="Coast, behind login until December 2026">
        <img src={coastUrl} alt="A coast in soft colors" />
      </Side>
      <Side title="Clouds behind the office">
        <img src={cloudsUrl} alt="Pixel clouds" />
      </Side>
      <Side title="Picture for shared links">
        <img src="/preview.jpg" alt="The office at sunset" />
      </Side>
      <Side title="Hammy’s portrait">
        <img src={portraitUrl} alt="Hammy’s face" />
      </Side>
    </div>
  );
}
