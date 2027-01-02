// Every piece of the office on its own. Each one is built and drawn by the
// functions that furnish the room, so this list holds no artwork.
import * as room from '../office/room';
import * as decor from '../office/decor';
import * as gaming from '../office/gaming';
import * as onDesk from '../office/desk';
import * as screens from '../office/screens';
import * as flat from '../office/lounge';
import { calendarSheet } from '../office/calendar';
import { beginMotion, chair } from '../office/chair';
import { newCooling, press } from '../office/cooling';
import { left, start, H, W } from '../office/pixel';
import { names } from '../office/objects';
import {
  cell,
  cells,
  columns,
  plushPose,
  restYaw,
  settle,
  spriteCell,
  travel,
} from '../office/hamster/mood';
import { hammyAt, pushed, startVisit } from '../office/hamster/routine';
import { cardHeight, cardWidth, shelves } from '../office/collection';
import { raceView } from '../office/highway';
import { wheelView, gaugeView } from '../office/dash';
import { gps, spot } from '../office/gps';
import { advance, demoRace, legLength, newRace, rivals } from '../office/race';
import { weatherAt } from '../office/skyway';
import { createFramebuffer } from '../office/framebuffer';
import { rect } from '../office/pixel';
import { setFog, setLight } from '../office/tone';
import { lighting } from '../office/roadside';
import {
  drawConvertible,
  drawLitter,
  drawRival,
  drawVehicle,
  models,
  paint,
} from '../office/vehicles';
import * as shell from '../office/solid/interior';
import * as work from '../office/solid/workstation';
import * as solid from '../office/solid/lounge';
import { seat } from '../office/solid/seat';
import { schemes } from '../office/solid/lighting';
import { outlines } from '../office/solid/outline';
import { plush } from '../office/solid/plush';
import { bake, group, heightScale } from '../office/solid/parts';

/** A quiet room, in the shape that the office keeps its state in. */
export function newState({ time = 'day', on = true, still = false } = {}) {
  return {
    now: new Date(2026, 11, 15, 10, 9),
    reduceMotion: still,
    time,
    channel: 'off',
    ps4: false,
    demo: null,
    deckOn: false,
    portraitOn: true,
    sleeping: false,
    mode: 'auto',
    lights: on,
    lamp: on,
    cooling: newCooling(),
    door: { open: false, since: -Infinity },
    fluffed: -Infinity,
    playing: false,
    laptop: false,
    bagOpen: false,
    empty: false,
    motion: null,
    push: null,
    work: null,
    lounge: null,
  };
}

const cools = (key) => (state, on, now) => {
  state.cooling = on ? press(newCooling(), key, now) : newCooling();
};
const both = (root, state) => [work.desk(root, state)].flatMap(Object.values);
const consoles = (root, state) => Object.values(work.media(root, state));
const props = (root, state) => work.accessories(root, state);
const onWall = (root, state) =>
  Object.values(shell.wall({ north: root, west: root }, state));
const cooling = (root, state) => solid.aircon(root, root, state);
/** Hides the walls that would stand between the camera and the room. */
function emptyRoom(root, state) {
  const { view, walls, posts } = shell.interior(root, state);
  walls.south.visible = walls.east.visible = false;
  for (const { post, beside } of posts)
    post.visible = beside.some((name) => walls[name].visible);
  return view;
}
const first = (root) => root.children.find((child) => child.isGroup);

/**
 * `solid` builds the 3D piece and `flat` draws the 2D one. `only` picks one
 * part of what `solid` builds: a name, or a function that finds it. `on` turns
 * the piece on or off, and `seed` keeps the grain that the room draws it with.
 */
export const pieces = {
  desk: {
    name: 'Desk',
    solid: both,
    only: first,
    flat: () => {
      onDesk.desk();
      onDesk.mount();
    },
    seed: 20,
  },
  chair: {
    name: names.chair,
    solid: (root, state, repaint) => seat(root, state, repaint),
    only: 'chair',
    flat: (state, t, now, { ctx, sheet }) => {
      // He leaves his chair for the rug or the couch at some times of day.
      const { mood, age, from, spot } = hammyAt(state, now);
      const { turn, hop } = plushPose(mood, age, from);
      chair(
        ctx,
        sheet ?? {},
        spot ? undefined : spriteCell(mood, age, restYaw + turn),
        state.reduceMotion ? 0 : hop,
      );
    },
    seed: 45,
  },
  couch: {
    name: names.couch,
    solid: (root, state) => solid.lounge(root, state),
    only: 'couch',
    flat: (state, t, now) => flat.couch(state, now, false),
    seed: 48,
    act: 'Fluff the pillows',
    on: (state, on, now) => {
      state.fluffed = now;
    },
  },
  table: {
    name: 'Side table',
    solid: solid.table,
    flat: () => flat.table(false),
    seed: 47.8,
  },
  plant: {
    name: 'Plant',
    solid: solid.plant,
    flat: () => flat.plant(false),
    seed: 49,
  },
  lamp: {
    name: names.lamp,
    solid: (root, state) => solid.lounge(root, state),
    only: 'lamp',
    flat: (state) => flat.floorLamp(state, false),
    seed: 49.5,
    on: (state, on) => {
      state.lamp = on;
    },
  },
  cabinet: {
    name: names.cabinet,
    solid: solid.cabinet,
    flat: () => flat.cabinet(),
    seed: 6,
  },
  bench: {
    name: 'Bench by the door',
    solid: (root, state) => solid.entry(root, state),
    flat: () => flat.entry(),
    seed: 5.4,
  },
  media: {
    name: 'Media console',
    solid: consoles,
    only: first,
    flat: () => gaming.mediaUnit(),
    seed: 32,
  },

  computer: {
    name: names.computer,
    solid: both,
    only: 'computer',
    flat: (state, t) => screens.mainScreen(state, t),
    seed: 25,
    on: (state, on) => {
      state.sleeping = !on;
    },
  },
  portrait: {
    name: names.portrait,
    solid: both,
    only: 'portrait',
    flat: (state, t) => screens.sideScreen(state, t),
    seed: 24,
    on: (state, on) => {
      state.portraitOn = on;
    },
  },
  laptop: {
    name: names.laptop,
    solid: both,
    only: 'laptop',
    flat: (state) => onDesk.laptop(state.laptop, state.sleeping),
    seed: 26,
    on: (state, on) => {
      state.laptop = on;
    },
  },
  mini: {
    name: names.mini,
    solid: both,
    only: 'mini',
    flat: (state) => onDesk.macMini(!state.laptop),
    seed: 27,
    on: (state, on) => {
      state.laptop = !on;
    },
  },
  kvm: {
    name: names.kvm,
    solid: both,
    only: 'kvm',
    flat: (state) => onDesk.kvm(state.laptop),
    seed: 28,
    on: (state, on) => {
      state.laptop = !on;
    },
  },
  keyboard: {
    name: names.keyboard,
    solid: both,
    only: 'keyboard',
    flat: () => {
      onDesk.keyboard();
      onDesk.mouse();
    },
    seed: 29,
  },
  lights: {
    name: names.lights,
    solid: props,
    only: 'lights',
    flat: (state) => onDesk.lightBar(state.lights),
    seed: 25.5,
    on: (state, on) => {
      state.lights = on;
    },
  },
  music: {
    name: names.music,
    solid: both,
    only: 'music',
    flat: () => onDesk.headphones(),
    seed: 31,
  },
  coffee: {
    name: names.coffee,
    solid: props,
    only: 'coffee',
    // It is only there in the morning.
    time: 'morning',
    flat: (state) => onDesk.coffee(state.empty),
    seed: 30,
    on: (state, on) => {
      state.empty = !on;
    },
  },

  tv: {
    name: names.tv,
    solid: consoles,
    only: 'tv',
    flat: (state, t) => gaming.tv(state, t),
    seed: 32.2,
    channel: true,
    on: (state, on) => {
      if (!on) state.channel = 'off';
    },
  },
  ps4: {
    name: names.ps4,
    solid: consoles,
    only: 'ps4',
    flat: (state) => gaming.ps4(state.ps4),
    seed: 32.1,
    on: (state, on) => {
      state.ps4 = on;
    },
  },
  handheld: {
    name: names.handheld,
    solid: consoles,
    only: 'handheld',
    flat: (state) => gaming.steamDeck(state.deckOn),
    seed: 32.3,
    on: (state, on) => {
      state.deckOn = on;
    },
  },
  gamepad: {
    name: names.gamepad,
    solid: consoles,
    only: 'gamepad',
    flat: () => gaming.gamepad(),
    seed: 32.4,
  },
  pegboard: {
    name: names.pegboard,
    solid: (root) => shell.pegboard({ north: root }),
    flat: () => decor.pegboard(),
    seed: 8,
  },

  window: {
    name: names.window,
    solid: emptyRoom,
    only: 'window',
    flat: (state, t) => {
      room.windowView(state.time, t, 0);
      room.windowFrame();
    },
    seed: 4,
  },
  board: {
    name: names.board,
    solid: onWall,
    only: 'board',
    flat: () => decor.board(),
    seed: 6,
  },
  calendar: {
    name: names.calendar,
    solid: onWall,
    only: 'calendar',
    flat: (state) => calendarSheet(state.now),
    seed: 6.5,
  },
  clock: {
    name: names.clock,
    solid: onWall,
    only: 'clock',
    flat: (state) => decor.clockFace(state.now),
    seed: 9,
  },
  robot: {
    name: names.robot,
    solid: onWall,
    only: 'robot',
    flat: () => decor.shelf(),
    seed: 7,
  },
  hanging: {
    name: 'Woven wall hanging',
    solid: solid.wallHanging,
    flat: () => flat.wallHanging(),
    seed: 7,
  },
  door: {
    name: names.door,
    solid: solid.door,
    flat: (state, t, now) => flat.door(state, now),
    seed: 5,
    on: (state, on, now) => {
      if (state.door.open !== on) state.door = { open: on, since: now };
    },
  },
  bag: {
    name: names.bag,
    solid: solid.entry,
    only: 'bag',
    flat: (state) => onDesk.laptopBag(state.bagOpen),
    seed: 5.6,
    on: (state, on) => {
      state.bagOpen = on;
    },
  },
  shell: {
    name: 'Empty room',
    solid: emptyRoom,
    flat: (state, t) => {
      room.shell(state.time);
      room.windowView(state.time, t, 0);
      room.windowFrame();
      room.carpet();
    },
    seed: 0,
  },

  fan: {
    name: names.fan,
    solid: solid.fan,
    flat: (state, t, now) => flat.fan(state, now, false),
    seed: 35,
    on: cools('fan'),
  },
  aircon: {
    name: names.aircon,
    solid: cooling,
    only: 'aircon',
    flat: (state, t, now) => flat.aircon(state, now),
    seed: 5,
    on: cools('aircon'),
  },
  switcher: {
    name: names.switcher,
    solid: cooling,
    only: 'switcher',
    flat: (state, t, now) => flat.switcher(state, now),
    seed: 5.5,
    on: cools('switcher'),
  },
};

/** Leaves one part of a model in sight, with whatever it hangs on. */
function isolate(root, part) {
  for (let one = part; one !== root; one = one.parent)
    for (const other of one.parent.children)
      if (other !== one) other.visible = false;
}

function lightRoom(state) {
  return ({ sky, sun }) => {
    const [above, below, warm, ambient, direct] = schemes[state.time];
    // The room dims at night, when its lamps carry the light.
    const power = state.time === 'night' ? 0.8 : 1;
    sky.color.set(above);
    sky.groundColor.set(below);
    sky.intensity = ambient * power;
    sun.color.set(warm);
    sun.intensity = direct * power;
  };
}

/** Builds one piece for the turntable. */
export function buildPiece(id, state) {
  const { solid: make, only } = pieces[id];
  return (root) => {
    root.scale.y = heightScale;
    let ready = () => {};
    const made = make(root, state, () => ready());
    bake(root);
    const part = typeof only === 'string' ? root.getObjectByName(only) : only;
    if (part) isolate(root, typeof part === 'function' ? part(root) : part);
    const parts = [made].flat();
    const outline = outlines(root);
    const target = typeof only === 'string' ? only : 'piece';
    if (typeof only !== 'string') {
      // The outline looks its object up by name.
      const shown = typeof part === 'function' ? part(root) : root;
      shown.name ||= target;
    }
    const update = (now) => {
      const seconds = state.reduceMotion ? 0 : now / 1000;
      for (const one of parts)
        if (one?.paint) one.paint(seconds);
        else if (typeof one === 'function') one(now);
    };
    let again = () => {};
    ready = () => {
      update(performance.now());
      again();
    };
    return {
      update,
      name: target,
      light: lightRoom(state),
      outline,
      grown(callback) {
        again = callback;
      },
    };
  };
}

/** Draws one piece in 2D onto a canvas as large as the room. */
export function drawPiece(id, ctx, state, now, sheet) {
  const { flat: draw, seed } = pieces[id];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.translate(left, 0);
  start(ctx, 58 + seed * 21);
  draw(state, state.reduceMotion ? 0 : now / 1000, now, { ctx, sheet });
}
export const roomSize = { width: W, height: H };

/** Hammy without his chair, in any mood */
export function buildHammy(hammy) {
  return (root) => {
    root.scale.y = heightScale;
    const place = group(root, 'hamster');
    const { mesh, pose } = plush();
    place.add(mesh);
    // The way he faces when he sits still, as on the sheet
    place.rotation.y = restYaw + Math.PI / 4;
    const outline = outlines(root);
    return {
      update(now) {
        const { mood, age } = hammy.at(now);
        pose({ mood, age }, 0);
      },
      name: 'hamster',
      light: lightRoom(hammy),
      outline,
    };
  };
}

/** What three quick taps do to the chair. Returns how long that takes. */
export function launchChair(state) {
  state.push = pushed(state, 'flight', performance.now());
  state.motion = state.push.motion = beginMotion(state.motion, 'flight');
  return state.motion.duration;
}
/** Lets the aircon or the fan run by itself, without the timer. */
export function blow(state, key) {
  state.cooling = key
    ? press(newCooling(), key, performance.now())
    : newCooling();
}

export { createRoom } from '../office/scene';
export { tipText } from '../office/guide';
export { icon, iconNames } from '../office/icons';
export { landscape } from '../office/scenery';
export { portrait as tellingAge } from '../office/hamster/routine';
export { palette as furColors } from '../office/hamster/model';
export { channelColor } from '../office/gaming';
export { schemes } from '../office/solid/lighting';

/** Hammy's sprite sheet, and where each mood is on it */
export const sheet = { cell, columns, count: cells.length };
export const moods = [...new Set(cells.map(({ mood }) => mood))];
export const spriteAt = (mood, age, yaw = 0) => {
  const frame = spriteCell(mood, age, restYaw + yaw);
  const hop = mood === 'sprint' ? Math.round(plushPose(mood, age).hop) : 0;
  return [(frame % columns) * cell, Math.floor(frame / columns) * cell, hop];
};

// Sample the actual straight track on the sheet. Start several cycles in
// so the 3D model uses its settled gait even when stepping backwards.
export function stride(mood) {
  const period = travel[mood];
  const start = (Math.floor(settle / period) + 1) * period;
  const frames = cells.filter(
    (c) => c.mood === mood && !c.curve && c.yaw === restYaw,
  );
  return {
    period,
    frames: frames.map(({ age }) => {
      const pose = plushPose(mood, age);
      const paws = ['frontLeft', 'frontRight', 'hindLeft', 'hindRight'];
      const grounded = paws.filter((paw) => !pose.hop && pose[paw][1] < 0.001);
      return { time: age + start, grounded: grounded.length };
    }),
  };
}

export function sunbath(state) {
  startVisit(state, 'window', performance.now(), 0, true);
}

/** The hobby cabinet's collection. Everything in it is made up. */
export const collection = shelves.flatMap(({ name, items }) =>
  items.map(({ title, text, draw }) => ({ shelf: name, title, text, draw })),
);
export const cardSize = { width: cardWidth, height: cardHeight };
export function drawCard(index, ctx) {
  start(ctx);
  collection[index].draw();
}

export const raceSize = { width: 348, height: 192 };
export function drawRace(ctx, now) {
  start(ctx);
  raceView(demoRace(now / 1000), 'day');
}

/** Hammy's car, the traffic and the six rivals. */
export const racers = ['Hammy', ...Object.keys(models), ...Object.keys(rivals)];
export const racerSize = { width: 148, height: 116 };
const garage = createFramebuffer(348, 192);
/** One vehicle of the race, as the chase camera or the overhead one sees it.
 * `side` moves it from the left edge of the road to the right one, and `turn`
 * turns it around, in degrees. At 180 it faces the camera. */
export function drawRacer(
  ctx,
  now,
  { racer, color, view, side, turn = 0, time, empty },
) {
  const light = lighting(time, 0);
  const flat = view === 'overhead';
  const s = flat ? 1.15 : 1.5;
  const place = {
    x: flat ? 174 : 174 + side * 70,
    y: 160,
    s,
    flat,
    yaw: (turn * Math.PI) / 180,
    rolling: now / 300,
    night: light.night,
  };
  garage.draw(() => {
    setLight(light);
    setFog(0);
    rect(0, 0, 348, 192, light.night ? '#2b2a4c' : '#4a475c');
    const rival = rivals[racer];
    if (racer === 'Hammy')
      drawConvertible(place, {
        seconds: now / 1000,
        distance: now / 1500,
        coat: color,
        boost: 0,
        air: 0,
        over: false,
        velocity: 0,
        still: false,
      });
    else if (rival) {
      drawRival(place, rival.kind, racer, empty ? 0 : rival.drops);
      drawLitter({ ...place, x: place.x + 46, y: 166 }, rival.drop, 0);
    } else drawVehicle(place, racer, paint[color % paint.length]);
  });
  const { width, height } = racerSize;
  const picture = new ImageData(
    new Uint8ClampedArray(garage.pixels.buffer),
    348,
    192,
  );
  const left = Math.round(place.x - width / 2);
  const top = 176 - height; // A little road below the wheels.
  ctx.putImageData(picture, -left, -top, left, top, width, height);
}

/** When something is close enough for a picture. */
const noticed = (most) => (race) => race.notices.some(({ z }) => z < most);
const ahead = (least, most) => (race) =>
  race.cars.some(({ rival, z }) => rival && z > least && z < most);
const vip = (race) =>
  race.cars.some(({ rival, z }) => rival === 'VIP' && z > 0.3);
/** The race's own events, each with its card and when to look. */
const events = {
  'traffic jam': ['jam', noticed(0.5)],
  'road works': ['works', noticed(0.35)],
  checkpoint: ['checkpoint', noticed(0.9)],
  'police chase': ['pursuit', ahead(0.3, 0.6)],
  'jeepney fiesta': ['fiesta', noticed(0.3)],
  motorcade: ['motorcade', vip],
  'carabao crossing': ['crossing', noticed(0.3)],
};
for (const name of Object.keys(rivals)) events[name] = [name, ahead(0.3, 0.5)];
const drops = ['cone', ...Object.values(rivals).map(({ drop }) => drop)];
/** What lies on the road, laid out to be seen at once. */
const displays = {
  'open road': {},
  pickups: {
    items: [
      { lane: -1, z: 0.2, coin: true },
      { lane: -1, z: 0.34, coin: true },
      { lane: -1, z: 0.5, coin: true },
      { lane: 0, z: 0.3, heart: true },
      { lane: 1, z: 0.25, ramp: false },
      { lane: 1, z: 0.6, ramp: true },
    ],
  },
  'dropped things': {
    items: drops.map((drop, i) => ({
      lane: (i % 3) - 1,
      z: 0.16 + Math.floor(i / 3) * 0.2,
      drop,
    })),
  },
};
// The boards point into the bend that the road takes there.
displays['sharp bend'] = { items: [{ gate: true, bend: 1, lane: 0, z: 0.9 }] };
export const sights = [...Object.keys(displays), ...Object.keys(events)];
export const areas = ['city', 'rice fields', 'town', 'beach', 'mountains'];

/** In the middle of one area. The first leg of a race is always clear. */
function inArea(race, area, weather = 'clear') {
  const leg = 5 + areas.indexOf(area);
  const distance = (leg + 0.5) * legLength;
  let seed = 1;
  for (; seed < 200; seed++) {
    const { rain, mist } = weatherAt({ distance, seed });
    if (weather === (rain ? 'rain' : mist ? 'mist' : 'clear')) break;
  }
  return Object.assign(race, { distance, arrivals: leg, seed });
}
/** A moment of a real race. Nothing can hit Hammy on the way to it. */
function sighted(sight) {
  const race = Object.assign(newRace({ seed: 5 }), { gear: 3, pace: 0.6 });
  if (displays[sight])
    return Object.assign(race, { calm: 99, ticks: 1 }, displays[sight]);
  const [card, seen] = events[sight];
  Object.assign(race, { calm: 0, deck: [card], nextRow: 0 });
  for (let i = 0; i < 6000 && !seen(race); i++) {
    race.safe = 1;
    advance(race);
  }
  return Object.assign(race, { safe: 0, news: null });
}
export function raceScene({ sight, area, weather, hearts }) {
  const race = inArea(sighted(sight), area, weather);
  race.lives = hearts;
  return race;
}
/** The traffic stands still. Rain, lamps and flags go on. */
export function drawScene(ctx, now, race, { time, view }) {
  start(ctx);
  raceView({ ...race, seconds: (now / 1000) % 12 }, time, { camera: view });
}

const signs = {
  'traffic jam': 'jam',
  'road works': 'works',
  checkpoint: 'checkpoint',
  'jeepney fiesta': 'fiesta',
  'carabao crossing': 'crossing',
  'sharp bend': 'bend',
};
export const mapSize = { width: spot.wide + 2, height: spot.tall + 2 };
/** The map alone. `away` is how far ahead the sign is, in legs. */
export function drawMap(ctx, { area, sign, away, rival }) {
  const race = inArea(newRace(), area);
  if (sign !== 'nothing')
    race.notices = [{ what: signs[sign], z: away * legLength, long: 0 }];
  if (rival) race.cars = [{ rival: 'Joy', z: -0.5 }];
  garage.draw(() => gps(race));
  const left = spot.left - 1,
    top = spot.top - 1;
  const pixels = new Uint8ClampedArray(garage.pixels.buffer);
  const { width, height } = mapSize;
  const picture = new ImageData(pixels, 348, 192);
  ctx.putImageData(picture, -left, -top, left, top, width, height);
}

export function drawIgnition(root, time) {
  const face = (name) =>
    start(root.querySelector('[data-race=' + name + ']').getContext('2d'));
  face('screen');
  raceView(newRace({ launch: true }), time);
  face('wheel');
  wheelView(0);
  face('tach');
  gaugeView(0, false);
  face('fuel');
  gaugeView(0, true);
}
