import sheetURL from './hamster/sheet.png';
import * as T from 'three';
import { createDiorama } from './solid/scene';
import {
  context2d,
  P,
  gradient,
  poly,
  W,
  H,
  left,
  start,
  clip,
  glow,
  tint,
  rect,
  oval,
  glyph,
} from './pixel';
import { shell, windowView, windowFrame, carpet } from './room';
import { calendarSheet } from './calendar';
import { board, shelf, clockFace, pegboard, corkCenter } from './decor';
import {
  broadcast,
  mediaUnit,
  ps4,
  steamDeck,
  tv,
  gamepad,
  channelColor,
} from './gaming';
import {
  desk,
  mount,
  keyboard,
  mouse,
  macMini,
  kvm,
  laptop,
  lightBar,
  barDust,
  coffee,
  headphones,
  mug,
  cans,
  laptopBag,
} from './desk';
import { monitor, mainScreen, sideScreen } from './screens';
import { chair, chairPose } from './chair';
import {
  anchor,
  cell,
  columns,
  plushPose,
  restYaw,
  spriteCell,
  sleeping,
} from './hamster/mood';
import { deskWork, hammyAt, seatAt } from './hamster/routine';
import { effects, marks } from './effects';
import {
  dragToLook,
  every,
  frameRoom,
  nearby,
  slideRoom,
  slideToEdge,
  staysInView,
  slideToward,
  watchSize,
} from './view';
import { traceSprite } from './trace';
import * as lounge from './lounge';
import { fanPose } from './cooling';
import { shafts, sunSpot, sunColor, sunlight, sunlightAt } from './sunlight';
import { across, fluff, places, swing, wallOf } from './layout';

// The drawing with a little air around it
const size = { w: W * 1.02, h: H - 8 };

// The screens that the camera can move to, and which way their walls lean
const closeUps = {
  computer: { screen: monitor, lean: 1 },
  tv: { screen: broadcast, lean: -1 },
};
// The 3D room needs WebGL 2. The 2D room draws the same objects on a plain canvas.
export function createRoom(parent, state, view = '3d', onLost = () => {}) {
  const canvas = document.createElement('canvas');
  const gl =
    view === '3d' &&
    canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      stencil: true,
    });
  parent.append(canvas);
  if (gl) return createDiorama(parent, state, canvas, gl, onLost);
  const disposal = new AbortController(),
    { signal } = disposal;
  const fallback = context2d(canvas);
  // The room at one pixel to a unit, before it is enlarged for the screen
  const art = document.createElement('canvas');
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-250, 250, 213, -213, 1, 1500);
  const ray = new T.Raycaster();
  const layers = [];
  let seconds = 0;
  // The desk side is 0 and the far side is 1. Each has its own layers.
  let side = 0,
    building = 0;
  // Screens and lamps make their own light, so the time of day does not tint them.
  const lit = new Set();
  // Pixel sprites sit on parallel planes. Z separates the walls, props and foreground.
  function layer(name, z, draw, whole = z >= 60) {
    const source = document.createElement('canvas');
    source.width = W;
    source.height = H;
    const ctx = context2d(source, { willReadFrequently: true });
    ctx.translate(left, 0);
    const map = new T.CanvasTexture(source);
    map.colorSpace = T.SRGBColorSpace;
    map.generateMipmaps = false;
    map.magFilter = map.minFilter = T.NearestFilter;
    const plane = new T.Mesh(
      new T.PlaneGeometry(W, H),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    );
    plane.position.z = z;
    scene.add(plane);
    const item = {
      name,
      plane,
      ctx,
      paint,
      side: building,
      left: -left,
      top: 0,
      /** @type {{ left: number, top: number, right: number, bottom: number } | null} */
      box: null,
    };
    let cropped = false;
    function paint() {
      ctx.clearRect(-left, 0, W, H);
      start(ctx, 58 + z * 21);
      draw(ctx, state.reduceMotion ? 0 : seconds);
      const shade = {
        morning: '#ffc76616',
        day: '#38496a2c',
        sunset: '#e94e4711',
        night: '#1a174a70',
      }[state.time];
      if (z < 60 && !lit.has(item)) {
        tint(shade);
        // The room dims in two steps, one for each lamp.
        const off = 2 - state.lights - state.lamp;
        if (off)
          tint(
            state.time === 'night'
              ? ['#23195349', '#23195391'][off - 1]
              : ['#45265322', '#45265344'][off - 1],
          );
      }
      // Crop the plane to opaque artwork once, avoiding full-screen overdraw per prop.
      if (!cropped && !whole) {
        const rgba = ctx.getImageData(0, 0, W, H).data;
        let l = W,
          r = 0,
          t = H,
          b = 0;
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            if (!rgba[4 * (y * W + x) + 3]) continue;
            l = Math.min(l, x);
            r = Math.max(r, x);
            t = Math.min(t, y);
            b = Math.max(b, y);
          }
        // A morning-only object has no bounds until its first visible frame.
        if (r < l) {
          plane.visible = false;
          return;
        }
        item.box = {
          left: l - left,
          top: t,
          right: r + 1 - left,
          bottom: b + 1,
        };
        // The chair's shadow is narrower if it is first drawn in the air.
        const pad = name === 'chair' ? 20 : 10;
        l = Math.max(l - pad, 0);
        r = Math.min(r + pad, W - 1);
        t = Math.max(t - (name === 'chair' ? 145 : pad), 0);
        b = Math.min(b + pad, H - 1);
        const w = r - l + 1,
          h = b - t + 1;
        plane.scale.set(w / W, h / H, 1);
        plane.position.set((r + l + 1 - W) / 2, (H - t - b - 1) / 2, z);
        // Upload only the sprite pixels on subsequent frames. Keep the drawing
        // functions in room coordinates, including the raised chair's full arc.
        const sprite = ctx.getImageData(l, t, w, h);
        source.width = w;
        source.height = h;
        ctx.putImageData(sprite, 0, 0);
        ctx.translate(left - l, -t);
        item.left = l - left;
        item.top = t;
        plane.visible = true;
        cropped = true;
      }
      map.needsUpdate = true;
    }
    layers.push(item);
    return item;
  }
  const bright = (...args) => {
    const item = layer(...args);
    lit.add(item);
    return item;
  };
  layer(null, 0, () => shell(state.time));
  const windowLayer = bright('window', 4, (_, t) =>
    windowView(state.time, t, state.reduceMotion ? 0 : panX),
  );
  layer('window', 4.5, windowFrame);
  const airconLayer = layer('aircon', 5, () =>
    lounge.aircon(state, performance.now()),
  );
  const switcherLayer = layer('switcher', 5.5, () =>
    lounge.switcher(state, performance.now()),
  );
  layer('board', 6, board);
  const calendar = layer('calendar', 6.5, () => calendarSheet(state.now));
  layer('robot', 7, shelf);
  layer('pegboard', 8, pegboard);
  const wallClock = layer('clock', 9, () => clockFace(state.now));
  layer(null, 10, carpet);
  function sunshine(far) {
    if (!sunlight(state.time)) return;
    const project = (/** @type {number[]} */ [x, y, z]) => {
      const point = far ? across({ x, y, z }) : { x, y, z };
      return P(point.x, point.y, point.z);
    };
    const color = sunColor(state.time);
    for (const { pool } of shafts) poly(pool.map(project), color + '60');
    glow(...project([sunSpot.x, sunSpot.y, sunSpot.z]), 50, color, 0.46, 0.55);
  }
  bright(null, 11, () => sunshine(false), true);
  // Paint over the desktop, but keep the source pinned to the glass as
  // the other layers shift with the pointer.
  const rays = bright(
    null,
    34,
    () => {
      if (!sunlight(state.time)) return;
      const color = sunColor(state.time);
      for (const { beam, alpha } of shafts) {
        const points = beam.map((p) => P(...p));
        const opacity = Math.round(255 * alpha).toString(16);
        poly(
          points,
          gradient(...points[0], ...points[3], [
            color + '58',
            color + opacity,
            color + '14',
          ]),
        );
      }
    },
    true,
  );
  layer(null, 20, desk);
  layer(null, 23, mount);
  const portraitLayer = bright('portrait', 24, (_, t) => sideScreen(state, t));
  const monitorLayer = bright('computer', 25, (_, t) => mainScreen(state, t));
  bright('lights', 25.5, () => lightBar(state.lights));
  layer('laptop', 26, () => laptop(state.laptop, state.sleeping));
  layer('mini', 27, () => macMini(!state.laptop));
  layer('kvm', 28, () => kvm(state.laptop));
  layer('keyboard', 29, keyboard);
  const mouseLayer = layer('keyboard', 29.7, () =>
    mouse(state.work && deskWork(state, performance.now())?.mouse),
  );
  const dust = bright(null, 29.8, (_, t) => barDust(t));
  layer('coffee', 30, () => state.time === 'morning' && coffee(state.empty));
  layer('music', 31, headphones);
  // The console is nearer than the desk, so it hides the foot of the desk's leg.
  layer(null, 32, mediaUnit);
  layer('ps4', 32.1, () => ps4(state.ps4));
  const tvLayer = bright('tv', 32.2, (_, t) => tv(state, t));
  layer('handheld', 32.3, () => steamDeck(state.deckOn));
  layer('gamepad', 32.4, gamepad);
  const fanLayers = [
    layer('fan', 35, () => lounge.fan(state, performance.now(), false)),
  ];
  layer(null, 47.8, () => lounge.table(false));
  const couchLayers = [
    layer('couch', 48, () => lounge.couch(state, performance.now(), false)),
  ];
  layer(null, 49, () => lounge.plant(false));
  bright('lamp', 49.5, () => lounge.floorLamp(state, false));

  building = 1;
  layer(null, 0, () => shell(state.time, true));
  const doorLayer = layer('door', 5, () =>
    lounge.door(state, performance.now()),
  );
  layer(null, 5.4, lounge.entry);
  layer('bag', 5.6, () => laptopBag(state.bagOpen));
  // The cabinet is nearer, and hides a little of the wall beside the bench.
  layer('cabinet', 6, lounge.cabinet);
  layer(null, 7, lounge.wallHanging);
  // The rug and the chair sit elsewhere in the picture from the far corner.
  const shifted =
    (from, draw) =>
    (ctx, ...rest) => {
      const to = across(from);
      const [a, b] = P(from.x, 0, from.z),
        [u, v] = P(to.x, 0, to.z);
      ctx.save();
      ctx.translate(u - a, v - b);
      draw(ctx, ...rest);
      ctx.restore();
    };
  layer(null, 10, shifted({ x: 142, z: 125 }, carpet));
  bright(null, 10.5, () => sunshine(true), true);
  bright('lamp', 11, () => lounge.floorLamp(state, true));
  couchLayers.push(
    layer('couch', 12, () => lounge.couch(state, performance.now(), true)),
  );
  layer(null, 13, () => lounge.plant(true));
  layer(null, 14, () => lounge.table(true));
  fanLayers.push(
    layer('fan', 47.5, () => lounge.fan(state, performance.now(), true)),
  );
  // From this corner the desk is the nearer of the two.
  layer(null, 47.6, lounge.mediaBack);
  layer('tv', 47.8, () => lounge.tvBack(state));
  layer(null, 48, lounge.deskBack);
  layer(null, 49, () => lounge.deskTop(state));
  layer('computer', 50, () => lounge.screenBack(state, false));
  layer('portrait', 51, () => lounge.screenBack(state, true));
  building = 0;
  const sheet = new Image();
  const plush = () => hammyAt(state, performance.now());
  const turned = Math.PI;
  /** The chair, Hammy and the smoke as seen from one side of the room. */
  function cast(far) {
    building = Number(far);
    const place = (spot) => {
      const { x, y, z } = far ? across(spot) : spot;
      return P(x, y, z);
    };
    const [x, y] = place({ x: 141, y: 0, z: 115 });
    const about = (draw) => (far ? shifted({ x: 141, z: 115 }, draw) : draw);
    // Smoke billows behind and in front of the chair. Everything else around
    // the hamster stays in front.
    const drift = (behind) => () => {
      if (state.reduceMotion) return;
      const now = performance.now();
      const { puffs, sparks } = effects(state.push?.motion, now);
      const spot = ({ u, d, h }) => [x + u, y + d / 2 - h];
      for (const p of puffs) {
        if (p.d < 0 !== behind) continue;
        const [a, b] = spot(p);
        const r = Math.round(p.size);
        if (!r) rect(a, b, 1, 1, p.color);
        else {
          oval(Math.round(a), Math.round(b), r, r, p.shade);
          oval(Math.round(a), Math.round(b) - 1, r - 1, r - 1, p.color);
        }
      }
      for (const p of sparks)
        if (p.d < 0 === behind) rect(...spot(p), p.size, p.size, p.color);
      if (behind) return;
      const pose = state.motion && chairPose(state.motion, now);
      const doing = plush();
      const [a, b] = doing.spot
        ? place(doing.spot)
        : [
            x + (pose ? pose.offset : 0),
            y - 45 - (pose ? pose.lift - pose.sink : 0),
          ];
      for (const { rows, u, h, color } of marks(doing))
        glyph(rows, a + u, b - h, color);
    };
    const behind = layer(null, 44, drift(true), true);
    // Separate the sprite for picking on the exposed cushion. During a
    // swivel the chair draws him between its two moving armrests instead.
    const separate = () => !far && (!state.motion || state.reduceMotion);
    const seated = layer(
      'chair',
      45,
      about((ctx) => {
        const moment = plush();
        const pose =
          state.motion && !state.reduceMotion
            ? chairPose(state.motion, performance.now())
            : { angle: 0, lift: 0, offset: 0, sink: 0 };
        if (far) pose.angle += turned;
        const { turn, hop } = plushPose(moment.mood, moment.age, moment.from);
        chair(
          ctx,
          sheet,
          moment.spot || separate()
            ? undefined
            : spriteCell(moment.mood, moment.age, restYaw + turn + pose.angle),
          state.reduceMotion ? 0 : hop,
          pose,
        );
      }),
    );
    // Off the chair he moves between the layers of the room.
    const roaming = layer(
      'hamster',
      47,
      (ctx) => {
        const { mood, age, spot: away, hidden, from, curve } = plush();
        const { turn, hop: lift } = plushPose(mood, age, from);
        const spot = away ?? (separate() && { ...seatAt, yaw: restYaw + turn });
        if (!spot || !sheet.naturalWidth) return;
        const [u, v] = place(spot).map(Math.round);
        const hop = state.reduceMotion ? 0 : Math.round(lift);
        if (!hidden) oval(u, v - 2, 18 - Math.round(hop / 2), 7, '#532239aa');
        const frame = spriteCell(
          mood,
          age,
          far ? (spot.farYaw ?? spot.yaw + turned) : spot.yaw,
          curve,
        );
        ctx.drawImage(
          sheet,
          (frame % columns) * cell,
          Math.floor(frame / columns) * cell,
          cell,
          cell,
          u - anchor[0],
          v - anchor[1] - hop,
          cell,
          cell,
        );
      },
      true,
    );
    const front = layer(null, 53, drift(false), true);
    building = 0;
    return { behind, seated, roaming, front, separate };
  }
  const casts = [cast(false), cast(true)];
  function depth({ spot, desk, hidden }) {
    if (!spot) return 45.5;
    if (state.held) return 65;
    if (state.visit && spot.y > 25) return 52;
    const nearer = spot.x + spot.z >= 256;
    // From the far side he is on the desk behind the screens, and passes in
    // front of the chair where he would otherwise pass behind it.
    if (side) return desk ? 49.5 : nearer || hidden ? 43 : 47;
    if (desk) return hidden ? 22.8 : spot.x > 75 ? 47 : 29.4;
    // Under the desk, its top and drawers cover him.
    return hidden ? 19 : nearer ? 47 : 43;
  }
  function arrange(doing) {
    const { plane } = casts[side].roaming;
    plane.visible = Boolean(doing.spot || casts[side].separate());
    if (!plane.visible) return;
    const z = depth(doing);
    if (plane.position.z === z) return;
    plane.position.z = z;
    plane.updateMatrixWorld();
    sortLayers();
  }
  const sortLayers = () =>
    layers.sort((a, b) => a.plane.position.z - b.plane.position.z);
  function restChair() {
    paintChair();
    // Trace a new expression, but not every breath or step of a spin.
    retrace('chair');
  }
  function paintChair() {
    const doing = plush();
    const { behind, seated, roaming, front } = casts[side];
    seated.paint();
    arrange(doing);
    if (roaming.plane.visible) roaming.paint();
    retrace('hamster');
    if (state.work && !side) mouseLayer.paint();
    behind.plane.visible = !state.reduceMotion && !sleeping(doing.mood);
    front.plane.visible = !state.reduceMotion;
    for (const smoke of [behind, front]) if (smoke.plane.visible) smoke.paint();
    dirty = true;
  }
  sheet.onload = restChair;
  sheet.src = sheetURL;
  const airLayers = [false, true].map((far) => {
    building = Number(far);
    const air = layer(
      null,
      // Behind whatever stands in front of the open floor on each side
      far ? 47.55 : 47.75,
      () => lounge.breeze(state, performance.now(), far),
      true,
    );
    lit.add(air);
    building = 0;
    return air;
  });
  // Light stays inside the room.
  const lightLayer = layer(null, 60, () =>
    clip(lounge.silhouette, () => {
      if (state.time === 'morning') {
        glow(...P(...sunlightAt(127)), 76, '#ffdd69', 0.41);
        glow(...P(...sunlightAt(70)), 100, '#ffb13e', 0.3, 0.62);
      } else if (state.time === 'day') {
        glow(...P(...sunlightAt(127)), 81, '#b6e4d4', 0.18);
      } else if (state.time === 'sunset') {
        glow(...P(...sunlightAt(127)), 92, '#ff7d38', 0.46);
      } else glow(95, 132, 90, '#525ad9', 0.26);
      if (state.lights) {
        glow(176, 178, 88, '#ff9d3a', 0.3, 0.7);
        glow(150, 118, 60, '#ffb14a', 0.2);
      }
      if (state.lamp) {
        const { x, y, z } = places.lamp;
        const strength =
          state.time === 'morning' || state.time === 'day' ? 0.5 : 1;
        glow(...P(x, y, z), 120, '#ff9630', 0.36 * strength);
        glow(...P(x, 0, z), 90, '#ff9941', 0.24 * strength, 0.5);
      }
      if (
        !state.sleeping &&
        (state.time === 'night' || state.time === 'sunset' || !state.lights)
      ) {
        glow(146, 178, 61, '#559fff', 0.26, 0.5);
        if (state.portraitOn) glow(196, 144, 38, '#9cb4ff', 0.17);
      }
      if (state.channel !== 'off') {
        const color = channelColor[state.channel];
        glow(397, 207, 83, color, 0.18);
        glow(393, 253, 51, color, 0.27, 0.27);
      }
    }),
  );
  building = 1;
  const farLight = layer(null, 60, () =>
    clip(lounge.silhouette, () => {
      if (state.lamp) {
        const { x, y, z } = across(places.lamp);
        glow(...P(x, y, z), 150, '#ff9630', 0.42);
        glow(...P(x + 40, 20, z + 30), 130, '#ff9941', 0.2, 0.6);
      }
      if (state.door.open) glow(...P(6, 40, 112), 60, '#ffb14a', 0.3);
      if (!state.lamp || state.time === 'night')
        glow(
          ...P(60, 60, 150),
          170,
          state.time === 'night' ? '#525ad9' : '#b6a4c4',
          0.12,
        );
    }),
  );
  building = 0;
  const fx = layer(null, 62, (_, t) => {
    fx.plane.visible =
      state.playing || (state.time === 'morning' && !state.empty);
    if (state.time === 'morning' && !state.empty)
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 6; i++) {
          const a = Math.floor((i * 3 + t * 8 + j * 7) % 18);
          rect(
            mug[0] - 3 + j * 5 + Math.sin(a * 0.51 + t * 2) * 1.7,
            mug[1] - 18 - a,
            a > 13 ? 1 : 2,
            2,
            a > 12 ? '#fff4dc77' : '#fff9e3df',
          );
        }
    if (state.playing)
      for (let i = 0; i < 2; i++) {
        const v = (t * 14 + i * 14) % 28;
        const x = cans[0] + Math.sin(v * 0.2) * 6 + i * 7,
          y = cans[1] - 16 - v;
        oval(x, y, 2, 1, '#ffec90', '#61243a');
        rect(x + 2, y - 6, 1, 7, '#ffec90');
        rect(x + 3, y - 6, 2, 2, '#ffec90');
      }
  });
  let aspect,
    viewHeight,
    zoom = 0,
    dirty = true;
  let panX = 0,
    panY = 0,
    targetX = 0,
    targetY = 0;
  let homeX = 0,
    homeY = 0,
    shift = 0,
    homeShift = 0,
    frameSize,
    width,
    viewport,
    onViewChange;
  function aim(x, y) {
    targetX = homeX + x;
    targetY = homeY + y;
  }
  sortLayers();
  const look = dragToLook(canvas, signal, {
    // A cropped room still slides under a finger with reduced motion.
    locked: () => zoom > 0 || (state.reduceMotion && !frameSize.spare),
    grab: () => [homeX, homeY, homeShift],
    turn([fromX, fromY, fromShift], dx, dy) {
      const [slid, rest] = slideRoom(fromShift, dx, frameSize);
      homeShift = slid;
      if (state.reduceMotion) return;
      homeX = T.MathUtils.clamp(fromX + rest * 4, -1.5, 1.5);
      homeY = T.MathUtils.clamp(fromY - dy * 4, -1.5, 1.5);
      aim(0, 0);
    },
    hover(x, y) {
      if (!state.reduceMotion) aim(x, y);
    },
  });
  // Hovering only shifts the depth. A longer drag also slides the room along.
  const slide = (pan) => Math.sign(pan) * Math.max(0, Math.abs(pan) - 0.5) * 30;
  function level() {
    homeX = homeY = 0;
    aim(0, 0);
  }
  function recenter() {
    level();
    homeShift = 0;
    turnTo(0);
  }
  /** Show the desk side or the far side. */
  function turnTo(next, still = state.reduceMotion) {
    if (side === next) return;
    side = next;
    refresh();
    restChair();
    onViewChange?.();
    // Restart the fold, even while the last one is running.
    canvas.classList.remove('flip');
    if (still) return;
    void canvas.offsetWidth;
    canvas.classList.add('flip');
  }
  // Two drawn sides stand in for the four views of the 3D room.
  const face = (view, still) => turnTo(view === 1 || view === 2 ? 1 : 0, still);
  const facing = () => side * 2;
  const drawn = (name) =>
    layers.find((layer) => layer.name === name && layer.side === side);
  function faces(name) {
    const wall = wallOf[name];
    return (
      Boolean(drawn(name)) &&
      (!wall || (wall === 'east' || wall === 'south') === Boolean(side))
    );
  }
  /** Whether an object is in sight once the room has finished sliding. */
  function shows(name) {
    return (
      faces(name) &&
      (!frameSize.spare ||
        staysInView(bounds(name), width, homeShift - shift, frameSize))
    );
  }
  /** Returns whether the other side came round, and not only this side's edge. */
  function rotate(direction) {
    const next = slideToEdge(homeShift, direction, frameSize);
    homeShift = next.shift;
    if (next.turns) turnTo(1 - side);
    return next.turns;
  }
  function reveal(name) {
    if (!faces(name)) turnTo(1 - side);
    homeShift = slideToward(bounds(name), width, shift, frameSize);
  }
  function settle(step) {
    panX += (targetX - panX) * step;
    panY += (targetY - panY) * step;
    shift += (homeShift - shift) * step;
    move(zoom);
  }
  function resize(w, h) {
    width = w;
    viewport = h;
    aspect = w / h;
    // Give each art pixel the same size. Close to a whole number of screen
    // pixels, frame the room to match it exactly. Otherwise enlarge the art by a
    // whole number and let the browser reduce it smoothly.
    const screen = h * devicePixelRatio;
    let fits = false;
    frameSize = frameRoom(w, h, size, (tall) => {
      const exact = screen / Math.max(1, Math.round(screen / tall));
      fits =
        exact >= Math.max(tall * 0.96, Math.min(W / aspect, tall)) &&
        exact <= tall * 1.05;
      return fits ? exact : tall;
    });
    const { tall, wide, spare } = frameSize;
    shift = homeShift = T.MathUtils.clamp(homeShift, -spare, spare);
    viewHeight = tall;
    const enlarge = fits
      ? 1
      : Math.min(4, Math.max(1, Math.ceil(screen / viewHeight)));
    art.width = Math.round(wide);
    art.height = Math.round(viewHeight);
    canvas.width = art.width * enlarge;
    canvas.height = art.height * enlarge;
    canvas.dataset.enlarged = String(enlarge);
    canvas.style.imageRendering = fits ? 'pixelated' : 'auto';
    move(zoom);
    // Resizing clears the canvas. Fill it before the browser paints.
    render();
  }
  let closeUp = closeUps.computer;
  function move(value, key) {
    if (key) closeUp = closeUps[key];
    const { screen, lean } = closeUp;
    zoom = value;
    if (zoom && side) turnTo(0, true);
    let height =
      viewHeight * (1 - zoom) + Math.min(screen.h, screen.w / aspect) * zoom;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.left = (-height * aspect) / 2;
    camera.right = -camera.left;
    camera.position.set(
      (screen.x + left - W / 2) * zoom + (shift - slide(panX)) * (1 - zoom),
      4 + (H / 2 - screen.y - 4) * zoom - slide(panY) * (1 - zoom),
      600,
    );
    camera.updateProjectionMatrix();
    // Straighten the screen as the camera settles directly in front of it.
    camera.projectionMatrix.elements[1] = (-lean * zoom * zoom) / height;
    // Project a subtle parallax around the desk depth as the pointer moves.
    const m = camera.projectionMatrix.elements;
    m[8] = (0.24 * panX * (1 - zoom)) / height / aspect;
    m[9] = (0.18 * panY * (1 - zoom)) / height;
    m[12] += 580 * m[8];
    m[13] += 580 * m[9];
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    if (!zoom) onViewChange?.();
    dirty = true;
  }
  function projectLayer(x, y, z) {
    const v = new T.Vector3(x + left - W / 2, H / 2 - y, z).project(camera);
    return [((v.x + 1) * width) / 2, ((1 - v.y) * viewport) / 2];
  }
  function project(name, x, y) {
    const spot = name === 'hamster' && (plush().spot ?? seatAt);
    const place = spot
      ? { ...spot, y: spot.y + 20 }
      : name === 'chair'
        ? { x: 141, y: 60, z: 115 }
        : places[name];
    if (place) {
      const p = side ? across(place) : place;
      [x, y] = P(p.x, p.y, p.z);
    }
    const z = drawn(name)?.plane.position.z ?? 0;
    return projectLayer(x, y, z);
  }
  function bounds(name) {
    const spot = name === 'hamster' && (plush().spot ?? seatAt);
    if (spot) {
      const { x, y, z } = side ? across(spot) : spot;
      const [u, v] = P(x, y, z);
      const depth = casts[side].roaming.plane.position.z;
      const [l, t] = projectLayer(u - 26, v - 66, depth),
        [r, b] = projectLayer(u + 26, v, depth);
      return { left: l, top: t, right: r, bottom: b };
    }
    const item = drawn(name);
    // Morning coffee has no artwork before its first morning, and an object of
    // the other side has none here.
    if (!item?.box) {
      const [x, y] = project(name, ...mug);
      return { left: x, top: y, right: x, bottom: y };
    }
    const { box, plane } = item;
    const [l, t] = projectLayer(box.left, box.top, plane.position.z),
      [r, b] = projectLayer(box.right, box.bottom, plane.position.z);
    return { left: l, top: t, right: r, bottom: b };
  }
  // Trace the sprite once. Later frames only copy the tracing.
  const tracing = context2d(document.createElement('canvas'));
  let marked,
    traced = false;
  function highlight(name) {
    marked = name;
    traced = false;
    dirty = true;
  }
  function retrace(...names) {
    if (!names.length || names.includes(marked)) traced = false;
  }
  function drawOutline(ctx) {
    const item = marked && drawn(marked);
    if (!item?.plane.visible) return;
    // A chair in motion leaves its outline behind.
    if (marked === 'chair' && state.motion && !state.reduceMotion) return;
    if (!traced) traceSprite(item.ctx, tracing);
    traced = true;
    placeLayer(ctx, item);
    ctx.drawImage(tracing.canvas, item.left, item.top);
  }
  function boardPoint(x, y) {
    const [cx, cy] = project('board', ...corkCenter);
    const scale = viewport / (camera.top * 2);
    return [(x - cx) / scale, (y - cy - (x - cx) / 2) / scale];
  }
  // Invert the isometric projection at the floor or at his carried height.
  function roomPoint(x, y, carry = false) {
    const [u, v] = projectLayer(...P(0, 0, 0), carry ? 65 : 45);
    const scale = viewport / (camera.top * 2);
    // Keep him inside the sprite canvas, even over the margin of a wide screen.
    const horizontal = (x - u) / scale;
    const vertical = (y - v) / scale;
    const half = carry
      ? T.MathUtils.clamp(horizontal, 32 - left - 226, W - left - 226 - 32) / 2
      : horizontal / 2;
    const height = carry ? 85 : 0;
    const middle = carry
      ? T.MathUtils.clamp(vertical, 32 - 168, H - 168 - 32) + height + 20
      : vertical;
    const point = { x: middle + half, z: middle - half, y: height };
    return side ? across(point) : point;
  }
  function pick(x, y, ignoreHammy = false) {
    // Raycaster assumes a straight view. Follow the slant of the parallax instead.
    const u = (x / width) * 2 - 1,
      v = 1 - (y / viewport) * 2;
    ray.ray.origin.set(u, v, -1).unproject(camera);
    ray.ray.direction
      .set(u, v, 1)
      .unproject(camera)
      .sub(ray.ray.origin)
      .normalize();
    for (const { name, plane, ctx, side: on } of [...layers].reverse()) {
      if (
        !name ||
        !plane.visible ||
        on !== side ||
        (ignoreHammy && name === 'hamster')
      )
        continue;
      const uv = ray.intersectObject(plane)[0]?.uv;
      if (!uv) continue;
      plane.material.map.transformUv(uv);
      const column = uv.x * ctx.canvas.width,
        row = uv.y * ctx.canvas.height;
      if (ctx.getImageData(column, row, 1, 1).data[3] > 145) return name;
    }
  }
  const hit = (x, y, reach = 2) => nearby(x, y, reach, pick);
  function refreshClock(dateChanged) {
    if (dateChanged) calendar.paint();
    wallClock.paint();
    dirty = true;
  }
  // Keep rapid taps responsive by redrawing just the changed props and their lighting.
  function refresh(...objects) {
    for (const layer of layers) {
      if (layer.side !== side) continue;
      if (
        !objects.length ||
        objects.includes(layer.name) ||
        layer === fx ||
        layer === lightLayer ||
        layer === farLight
      )
        layer.paint();
    }
    dust.plane.visible = state.lights && !state.reduceMotion;
    if (state.reduceMotion && frameSize) {
      level();
      settle(1);
    }
    retrace(...objects);
    dirty = true;
  }
  // A canvas compositor preserves the same Three.js projection on devices without WebGL 2.
  function render() {
    scene.updateMatrixWorld();
    const ctx = context2d(art);
    ctx.resetTransform();
    ctx.clearRect(0, 0, art.width, art.height);
    ctx.imageSmoothingEnabled = false;
    for (const layer of layers) {
      if (!layer.plane.visible || layer.side !== side) continue;
      layer.plane.material.map.updateMatrix();
      placeLayer(ctx, layer);
      ctx.drawImage(layer.ctx.canvas, layer.left, layer.top);
    }
    drawOutline(ctx);
    fallback.clearRect(0, 0, canvas.width, canvas.height);
    fallback.imageSmoothingEnabled = false;
    fallback.drawImage(art, 0, 0, canvas.width, canvas.height);
  }
  function placeLayer(ctx, { plane }) {
    const depth =
      plane === rays.plane ? windowLayer.plane.position.z : plane.position.z;
    const [x, y] = projectLayer(0, 0, depth);
    const scale = art.height / (camera.top * 2);
    ctx.setTransform(
      scale,
      closeUp.lean * zoom * zoom * scale * 0.5,
      0,
      scale,
      (x * art.width) / width,
      (y * art.height) / viewport,
    );
  }
  const wakingDue = every(1000 / 24),
    dozingDue = every(1000 / 8),
    outsideDue = every(1000 / 6, 10),
    mainDue = every(1000 / 12),
    sideDue = every(1000 / 12, 21),
    tvDue = every(1000 / 12, 42),
    dustDue = every(1000 / 12, 63);
  // Repaint a moving object until its motion ends, and once more at rest.
  const moving = new Set();
  function follow(layer, busy) {
    if (busy || moving.has(layer)) {
      layer.paint();
      if (layer.name) retrace(layer.name);
      dirty = true;
    }
    if (busy) moving.add(layer);
    else moving.delete(layer);
  }
  let request,
    previous = 0;
  function animate(t) {
    seconds = t / 1000;
    // Follow every frame of a push, then ease off as the hamster settles.
    const dozing = sleeping(plush().mood);
    const waking = wakingDue(t),
      breathing = dozingDue(t);
    if (state.motion || (dozing ? breathing : waking)) paintChair();
    if (waking) {
      const now = performance.now();
      const { running } = state.cooling;
      follow(couchLayers[side], now - state.fluffed < fluff + 300);
      follow(fanLayers[side], fanPose(state, now).moving);
      follow(airLayers[side], Boolean(running));
      if (side) follow(doorLayer, now - state.door.since < swing);
      else {
        follow(airconLayer, running === 'aircon');
        follow(switcherLayer, state.cooling.auto);
      }
    }
    // Only the breeze, Hammy and what he moves are animated on the far side.
    if (side) return;
    // Stepped animation on the native pixel grid. Wake only the visible
    // programs, with a slower cadence for the distant scenery.
    if (outsideDue(t)) {
      windowLayer.paint();
      dirty = true;
    }
    if (mainDue(t) && !state.sleeping) {
      monitorLayer.paint();
      dirty = true;
    }
    if (sideDue(t) && !state.sleeping && state.portraitOn) {
      portraitLayer.paint();
      dirty = true;
    }
    if (tvDue(t) && state.channel !== 'off') {
      tvLayer.paint();
      dirty = true;
    }
    if (dustDue(t)) {
      if (state.lights) dust.paint();
      if (fx.plane.visible) fx.paint();
      dirty = true;
    }
  }
  function frame(t) {
    request = requestAnimationFrame(frame);
    if (parent.hidden || document.hidden) return;
    const blend = 1 - Math.exp(-(t - previous) / (look.dragging() ? 24 : 110));
    previous = t;
    const difference =
      Math.abs(targetX - panX) +
      Math.abs(targetY - panY) +
      Math.abs(homeShift - shift) / 20;
    if (difference > 0.005) settle(state.reduceMotion ? 1 : blend);
    if (!state.reduceMotion) animate(t);
    if (dirty) {
      render();
      dirty = false;
    }
  }
  watchSize(parent, signal, resize);
  refresh();
  frame(0);
  function dispose() {
    cancelAnimationFrame(request);
    disposal.abort();
    canvas.remove();
  }
  return {
    move,
    refresh,
    refreshClock,
    hit,
    project,
    bounds,
    boardPoint,
    roomPoint,
    dropTarget: (x, y) => pick(x, y, true),
    facingYaw: () => (side ? turned : 0),
    canvas,
    restChair,
    recenter,
    rotate,
    face,
    facing,
    shows,
    reveal,
    highlight,
    dispose,
    onOrbit(callback) {
      onViewChange = callback;
    },
    solid: false,
  };
}
