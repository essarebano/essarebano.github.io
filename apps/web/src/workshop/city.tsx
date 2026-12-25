import * as T from 'three';
import { useCallback, useMemo, useState } from 'react';
import {
  progressAt,
  quiet,
  type Encounter,
} from '../desktop/wallpaper/calendar';
import { createFlat, height, width } from '../desktop/wallpaper/flat';
import {
  boxSize,
  createList,
  headings,
  packed,
  type List,
} from '../desktop/wallpaper/list';
import {
  buildCity,
  crane,
  mall,
  market,
  railway,
} from '../desktop/wallpaper/makati';
import {
  drawDog,
  drawGear,
  drawPerson,
  look,
  type Cover,
  type Pose,
  type Role,
} from '../desktop/wallpaper/people';
import { parts } from '../desktop/wallpaper/palette';
import { drawStall, type Kitchen, type Now } from '../desktop/wallpaper/props';
import {
  drawVehicle,
  lengths,
  type Vehicle,
} from '../desktop/wallpaper/vehicles';
import { createWorld, type View, type World } from '../desktop/wallpaper/world';
import { airAt, type Air } from './air';
import { buildCityModel } from './city-stage';
import { Art, Pair, Side, Turn, useStill } from './Stage';

export type Way = keyof typeof headings;
export const ways = Object.keys(headings) as Way[];

// Everything stands here, on open ground in front of the 2D view.
const spot = { x: 350, z: -60 };
const paving = packed('#8d95a0');
/** The 2D picture looks down at an angle. See flat.ts. */
const flatView = {
  west: 30,
  bottom: 358,
  deep: 0.55,
  tall: Math.sqrt(1 - 0.55 ** 2),
};

interface Size {
  long: number;
  tall: number;
}
type Draw = (list: List, seconds: number, air: Air & { dark: number }) => void;

/** One thing from the city, in 3D on a turntable and in 2D beside it */
function CityPiece({
  name,
  size: { long, tall },
  draw,
  hour: asked,
  rain = 0,
}: Air & { name: string; size: Size; draw: Draw }) {
  const still = useStill();
  const hour = asked % 24;
  const fill = useMemo(() => {
    const list = createList();
    return (moment: number) => {
      // Both pictures hold the same moment when nothing may move.
      const seconds = still ? 0.25 : moment;
      const air = airAt({ hour, rain });
      list.clear();
      draw(list, seconds, air);
      list.at(0, 0, 0);
      return { ...air, list };
    };
  }, [draw, hour, rain, still]);
  const make = useMemo(() => {
    const ground = createList();
    ground.box(spot.x, -1, spot.z, long + 8, 1, long + 8, paving);
    const half = long / 2 + 4;
    return buildCityModel(
      new T.Box3(
        new T.Vector3(spot.x - half, -1, spot.z - half),
        new T.Vector3(spot.x + half, tall, spot.z + half),
      ),
      fill,
      ground,
    );
  }, [fill, long, tall]);

  const [flat] = useState(() => {
    const city = createList();
    city.box(350, -1, -200, 2000, 1, 900, paving);
    // The 2D painter only reads the still shapes of its world.
    return createFlat({ city } as unknown as World);
  });
  const { west, bottom, deep, tall: up } = flatView;
  const crop = {
    width: Math.round(long + 10),
    height: Math.round(long * deep + tall * up + 10),
  };
  const [scratch] = useState(() => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d')!;
    return { context, image: context.createImageData(width, height) };
  });
  const paint = useCallback(
    (context: CanvasRenderingContext2D, now: number) => {
      const view = {
        ...fill(now / 1000),
        seconds: now / 1000,
        cut: hour + rain,
      };
      flat(scratch.image.data, view as unknown as View, hour);
      scratch.context.putImageData(scratch.image, 0, 0);
      const x = spot.x - west - crop.width / 2;
      const floor = bottom + (spot.z + long / 2) * deep + 5;
      context.drawImage(
        scratch.context.canvas,
        -Math.round(x),
        -Math.round(floor - crop.height),
      );
    },
    [
      fill,
      flat,
      scratch,
      hour,
      rain,
      long,
      west,
      bottom,
      deep,
      crop.width,
      crop.height,
    ],
  );
  return (
    <Pair>
      <Side title={name + ' in 3D'}>
        <Turn label={name + ' as a 3D model'} make={make} playing={!still} />
      </Side>
      <Side title={name + ' in 2D'}>
        <Art
          label={name + ' as a pixel drawing'}
          {...crop}
          draw={paint}
          playing={!still}
          fill={1}
        />
      </Side>
    </Pair>
  );
}

export const vehicles = Object.keys(lengths) as Vehicle[];
const vehicleNames: Record<Vehicle, string> = {
  jeepney: 'Jeepney',
  bus: 'Bus',
  car: 'Car',
  suv: 'SUV',
  taxi: 'Taxi',
  van: 'Van',
  motorcycle: 'Motorcycle',
  delivery: 'Delivery rider',
  truck: 'Truck',
  mixer: 'Cement mixer',
  digger: 'Digger',
};
export interface VehicleArgs {
  vehicle: Vehicle;
  /** Picks the paint, the riders and the small differences */
  paint: number;
  hour: number;
  rain: number;
  braking: boolean;
  hazard: boolean;
  /** Which way it points in the 2D drawing */
  heading: Way;
}
export function CityVehicle({
  vehicle,
  paint,
  hour,
  rain,
  braking,
  hazard,
  heading,
}: VehicleArgs) {
  const draw = useCallback<Draw>(
    (list, seconds, { dark }) =>
      drawVehicle(
        list,
        vehicle,
        paint,
        { ...spot, heading: headings[heading] },
        { dark, braking, seconds, hazard, wet: rain > 0.3 },
      ),
    [vehicle, paint, rain, braking, hazard, heading],
  );
  const size = useMemo(
    () => ({
      long: lengths[vehicle] + 2,
      tall:
        { bus: 19, truck: 21, mixer: 20, digger: 24 }[vehicle as string] ?? 16,
    }),
    [vehicle],
  );
  return (
    <CityPiece
      name={vehicleNames[vehicle]}
      size={size}
      draw={draw}
      hour={hour}
      rain={rain}
    />
  );
}

const roleNames: Record<Role, string> = {
  student: 'Student',
  office: 'Office worker',
  nurse: 'Nurse',
  casual: 'Someone out for a walk',
  elder: 'Elder',
  jogger: 'Jogger',
  taho: 'Taho vendor',
  sweeper: 'Street sweeper',
  builder: 'Construction worker',
  enforcer: 'Traffic enforcer',
  guard: 'Security guard',
  dogStroller: 'Dog in a stroller',
  dogWalker: 'Dog walker',
  cyclist: 'Cyclist',
  runner: 'Marathon runner',
  child: 'Child',
  band: 'Marching band member',
  dancer: 'Fiesta dancer',
  artist: 'Concert artist',
};
export const roles = Object.keys(roleNames) as Role[];
const poseList: Record<Pose, true> = {
  stand: true,
  walk: true,
  run: true,
  sit: true,
  cheer: true,
  ride: true,
  halt: true,
  direct: true,
  wave: true,
  push: true,
};
export const poses = Object.keys(poseList) as Pose[];
export const covers = ['none', 'umbrella', 'bag', 'raincoat'] as const;
const geared: Role[] = [
  'child',
  'dogStroller',
  'dogWalker',
  'taho',
  'cyclist',
  'sweeper',
];
const wide: Role[] = ['dogStroller', 'dogWalker', 'taho', 'cyclist'];
export interface PersonArgs {
  role: Role;
  /** Picks the clothes, the skin and the hair */
  outfit: number;
  pose: Pose;
  /** What they hold over their head */
  cover: (typeof covers)[number];
  /** A Santa hat for some */
  festive: boolean;
  hour: number;
  heading: Way;
}
export function CityPerson({
  role,
  outfit,
  pose,
  cover,
  festive,
  hour,
  heading,
}: PersonArgs) {
  const draw = useMemo<Draw>(() => {
    const wear = look(role, outfit, festive);
    const place = { ...spot, heading: headings[heading] };
    const over: Cover = cover === 'none' ? undefined : cover;
    return (list, seconds) => {
      const phase = seconds * (pose === 'run' ? 2.6 : 1.4);
      drawPerson(list, wear, place, pose, phase, over, outfit, 1);
      if (geared.includes(role))
        drawGear(list, role, wear, place, outfit, phase);
    };
  }, [role, outfit, pose, cover, festive, heading]);
  const size = useMemo(
    () => ({ long: wide.includes(role) ? 24 : 10, tall: 15 }),
    [role],
  );
  return (
    <CityPiece
      name={roleNames[role]}
      size={size}
      draw={draw}
      hour={hour}
      rain={0}
    />
  );
}

export function CityDog({ coat, hour }: { coat: number; hour: number }) {
  const draw = useCallback<Draw>(
    (list, seconds) => drawDog(list, spot, coat, seconds * 1.6),
    [coat],
  );
  const size = useMemo(() => ({ long: 10, tall: 6 }), []);
  return (
    <CityPiece name="Stray dog" size={size} draw={draw} hour={hour} rain={0} />
  );
}

const kitchenNames: Record<Kitchen, string> = {
  coffee: 'Coffee cart',
  juice: 'Juice stand',
  barbecue: 'Barbecue stall',
  streetFood: 'Street food stall',
};
export const kitchens = Object.keys(kitchenNames) as Kitchen[];
/** A cart with its owner and a short line of customers */
export function CityStall({ stall, hour }: { stall: Kitchen; hour: number }) {
  const draw = useMemo<Draw>(() => {
    return (list, seconds, { dark, rain }) => {
      const dressed: Now['dressed'] = (role, seed) => look(role, seed);
      // Just enough of a street for one stall: everybody has arrived.
      const now: Partial<Now> = {
        list,
        seconds,
        dark,
        rain,
        dressed,
        ease: (_, goal) => goal,
        person(role, seed, place, pose = 'stand', phase = 0, extra) {
          drawPerson(
            list,
            dressed(role, seed),
            place,
            pose,
            phase,
            undefined,
            seed,
            0,
          );
          extra?.prop?.(
            {
              ...place,
              y: place.y ?? 0,
              heading: place.heading ?? 0,
              slant: 0,
            },
            true,
          );
          return true;
        },
      };
      drawStall(now as Now, stall, spot.x, spot.z, true);
    };
  }, [stall]);
  const size = useMemo(() => ({ long: 34, tall: 32 }), []);
  return (
    <CityPiece
      name={kitchenNames[stall]}
      size={size}
      draw={draw}
      hour={hour}
      rain={0}
    />
  );
}

/** Where to look, and how far around it */
const views = {
  park: { name: 'The park', x: 142, z: -78, across: 190, tall: 40 },
  plaza: {
    name: 'Café umbrellas on the plaza',
    x: 360,
    z: -66,
    across: 130,
    tall: 30,
  },
  crossing: {
    name: 'Crossing on Ayala Avenue',
    x: 202,
    z: -218,
    across: 150,
    tall: 40,
  },
  offices: { name: 'Office towers', x: 60, z: -330, across: 260, tall: 190 },
  market: {
    name: 'Night market',
    x: (market.left + market.right) / 2,
    z: -330,
    across: 170,
    tall: 60,
  },
  tower: {
    name: 'Unfinished tower and crane',
    x: crane.x,
    z: crane.z,
    across: 170,
    tall: 200,
  },
  mall: { name: 'The mall', x: mall.x, z: mall.z, across: 160, tall: 70 },
  station: {
    name: 'Train station over EDSA',
    x: railway.sign,
    z: -330,
    across: 230,
    tall: 70,
  },
  underpass: { name: 'EDSA underpass', x: 515, z: -219, across: 250, tall: 40 },
  terminal: { name: 'Bus stop on EDSA', x: 560, z: -40, across: 150, tall: 40 },
  village: { name: 'Gated village', x: 700, z: -380, across: 260, tall: 50 },
  settlement: {
    name: 'Homes beside EDSA',
    x: 700,
    z: 0,
    across: 260,
    tall: 50,
  },
  city: {
    name: 'The whole miniature',
    x: 330,
    z: -190,
    across: 900,
    tall: 230,
  },
} as const;
export type PlaceId = keyof typeof views;
export const placeIds = Object.keys(views) as PlaceId[];

const boxAround = ({
  x,
  z,
  across,
  tall,
}: {
  x: number;
  z: number;
  across: number;
  tall: number;
}) =>
  new T.Box3(
    new T.Vector3(x - across / 2, 0, z - across / 2),
    new T.Vector3(x + across / 2, tall, z + across / 2),
  );

/** The streets and towers, with the blocks around them that a camera sees */
let blocks: List | undefined;
function cityWithSurroundings() {
  if (blocks) return blocks;
  blocks = createList();
  buildCity(blocks);
  buildCity(blocks, true);
  return blocks;
}
/** Leaves out whoever is past the edge of the miniature. */
function onTheLand(list: List) {
  for (const [rows, count] of [
    [list.boxes, list.boxCount],
    [list.tubes, list.tubeCount],
    [list.balls, list.ballCount],
  ] as const)
    for (let at = 0; at < count * boxSize; at += boxSize)
      if (rows[at] < -280 || rows[at] > 900 || rows[at + 2] < -470)
        rows.fill(0, at + 3, at + 6);
}

/** Runs the city around a moment, with everybody already in place. */
function runWorld(world: World, start: number, pace: number, long = Infinity) {
  world.settle(start);
  let begun: number | undefined;
  let before = 0;
  return (now: number) => {
    begun ??= now;
    let passed = now - begun;
    if (passed > long) {
      begun = now;
      passed = before = 0;
      world.settle(start);
    }
    const total = start + passed * pace;
    world.step(Math.min(0.1, Math.max(0, passed - before)), total);
    before = passed;
    return world.draw(total, now);
  };
}

export interface PlaceArgs {
  place: PlaceId;
  hour: number;
  weather: 'clear' | 'rain' | 'flood';
}
/** A part of the 3D city that turns, with its traffic and people */
export function CityPlace({ place, hour, weather }: PlaceArgs) {
  const still = useStill();
  const make = useMemo(() => {
    const world = createWorld({
      calendar: () => ({
        ...quiet,
        rain: { clear: undefined, rain: 'always', flood: 'flood' }[weather] as
          undefined | 'always' | 'flood',
      }),
    });
    const total = 5 + progressAt(hour < 5 ? hour + 24 : hour);
    const run = runWorld(world, total, 0);
    if (place !== 'city')
      return buildCityModel(
        boxAround(views[place]),
        run,
        cityWithSurroundings(),
      );
    return buildCityModel(
      boxAround(views.city),
      (now) => {
        const view = run(now);
        onTheLand(view.list);
        return view;
      },
      world.city,
    );
  }, [place, hour, weather]);
  const { name } = views[place];
  return (
    <Side title={name}>
      <Turn label={name + ' as a 3D model'} make={make} playing={!still} />
    </Side>
  );
}

const surprises: Record<
  Encounter,
  {
    name: string;
    at: number;
    skip: number;
    x: number;
    z: number;
    across: number;
    tall: number;
  }
> = {
  dog: {
    name: 'A guard chases a stray dog',
    at: 9,
    skip: 9,
    x: 170,
    z: -40,
    across: 230,
    tall: 30,
  },
  balloon: {
    name: 'A balloon gets away',
    at: 9,
    skip: 0.5,
    x: 215,
    z: -52,
    across: 90,
    tall: 60,
  },
  selfie: {
    name: 'Friends take a selfie',
    at: 9,
    skip: 0.5,
    x: 149,
    z: -117,
    across: 60,
    tall: 20,
  },
  breakdown: {
    name: 'A jeepney breaks down',
    at: 9,
    skip: 6,
    x: 260,
    z: -219,
    across: 280,
    tall: 40,
  },
};
export const encounters = Object.keys(surprises) as Encounter[];
/** Small scenes that a visitor only sees by chance */
export function CitySurprise({ surprise }: { surprise: Encounter }) {
  const still = useStill();
  const make = useMemo(() => {
    const { at, skip } = surprises[surprise];
    const world = createWorld({
      calendar: () => ({ ...quiet, encounters: [{ kind: surprise, at }] }),
    });
    // A part of the day takes a minute, so the scene plays at its real speed.
    const start = parts.length + progressAt(at) + skip / 60;
    return buildCityModel(
      boxAround(surprises[surprise]),
      runWorld(world, start, 1 / 60, 30 - skip),
      cityWithSurroundings(),
    );
  }, [surprise]);
  const { name } = surprises[surprise];
  return (
    <Side title={name}>
      <Turn label={name + ', in 3D'} make={make} playing={!still} />
    </Side>
  );
}
