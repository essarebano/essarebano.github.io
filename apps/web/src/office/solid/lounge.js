import * as T from 'three';
import {
  box,
  group,
  rod,
  drum,
  ring,
  shadow,
  surface,
  ball,
  glow,
} from './parts';
import { bench, doorPose, floor, fluffPose, places } from '../layout';
import { airflow, dial, fanPose, louvers, trail, wisps } from '../cooling';
import { cardHeight, cardWidth, shelves } from '../collection';
import { cane as caning, cloths, weaving } from '../lounge';
import { rect, oval, line, gradient, ink } from '../pixel';
/** @import { OfficeState } from '../state' */

const walnut = '#85403a',
  oak = '#e79857',
  dark = '#4d2836',
  brass = '#ffc069',
  cream = '#ffe4b4',
  black = '#2a2438';
const green = {
  deep: '#2a4d3b',
  base: '#3d7050',
  soft: '#548662',
  lit: '#74a277',
};
// The plant stays the freshest green in the room.
const foliage = ['#46894f', '#62a75c', '#2c5a3e', '#83c26c'];
const cane = '#e0b878',
  weave = '#a8683c',
  rosewood = '#7d3d35',
  honey = '#cf8148',
  indigo = '#35507d';

/**
 * A pedestal fan beside the desk.
 * @param {OfficeState} state
 */
export function fan(root, state) {
  const { x, z } = places.fan;
  shadow(root, x, 0.3, z, 50, 50, 0.5);
  const stand = group(root, 'fan', x, 0, z);
  drum(stand, 0, 2, 0, 16, 4, black, 14, 20);
  drum(stand, 0, 4.4, 0, 11, 1.2, '#5a5168', 11, 20);
  drum(stand, 0, 28, 0, 2, 48, '#d9cbbd');
  drum(stand, 0, 40, 0, 3.4, 8, black);
  drum(stand, 0, 50, 0, 2.6, 6, '#5a5168');
  const head = group(stand, '', 0, 66, 0);
  rod(head, [0, -14, -4], [0, -2, -5], 2.6, black);
  drum(head, 0, 0, -9, 7, 13, '#efe0c8', 6).rotation.x = Math.PI / 2;
  drum(head, 0, 0, -16, 4.5, 3, black).rotation.x = Math.PI / 2;
  // A wire cage of rings and spokes, open enough to see the blades turn
  for (const [at, r, thick] of [
    [2, 20, 1.3],
    [8, 14, 0.5],
  ])
    ring(head, 0, 0, at, r, thick, thick > 1 ? '#efe0c8' : '#cbbcae');
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const [u, v] = [Math.cos(a), Math.sin(a)];
    rod(head, [u * 4, v * 4, 9.5], [u * 20, v * 20, 2.5], 0.45, '#cbbcae');
  }
  drum(head, 0, 0, 10, 4.4, 2, '#e8674a', 4.4, 16).rotation.x = Math.PI / 2;
  const blades = group(head, '', 0, 0, 3);
  for (let i = 0; i < 4; i++) {
    const blade = group(blades);
    blade.rotation.z = (i * Math.PI) / 2;
    const paddle = box(blade, 0, 10.4, 0, 10, 14, 1, '#58a9b4', 3);
    paddle.rotation.y = 0.5;
  }
  drum(blades, 0, 0, 0, 4, 4, '#3b7f8c').rotation.x = Math.PI / 2;
  return (now) => {
    const { spin, sweep, moving } = fanPose(state, now);
    head.rotation.y = 1.25 + sweep;
    blades.rotation.z = -spin;
    return moving;
  };
}

/**
 * A window-type aircon in its own frame, and the timer both machines plug into.
 * @param {OfficeState} state
 */
export function aircon(wall, root, state) {
  const { y, z } = places.aircon;
  const unit = group(wall, 'aircon', 0, y, z);
  box(unit, 2, 0, 0, 8, 41, 55, walnut, 1);
  box(unit, 3, 0, 0, 8, 36, 50, oak, 0.8);
  box(unit, 10, 0, 0, 15, 31, 45, '#e9e1d2', 1.6);
  box(unit, 17.6, -2, 6, 1, 23, 29, '#cfc5b6', 0.5);
  for (let i = 0; i < 9; i++)
    box(unit, 18.2, -12 + i * 2.5, 6, 0.9, 1, 28, '#f8f2e6');
  // Outlet with swinging louvers along the top
  box(unit, 17.4, 12, 0, 1, 5, 41, '#4a4358');
  const vanes = Array.from({ length: 7 }, (_, i) => {
    const vane = group(unit, '', 18, 12, -18 + i * 6);
    box(vane, 0.6, 0, 0, 3, 4.6, 0.9, '#f8f2e6');
    return vane;
  });
  box(unit, 17.6, -2, -15.5, 1.2, 23, 9, '#b9afa3', 0.5);
  for (const v of [2, -7]) {
    drum(unit, 18.8, v, -15.5, 3, 1.6, '#5a5168').rotation.z = Math.PI / 2;
    box(unit, 19.8, v + 1.2, -15.5, 0.5, 2.4, 0.9, cream);
  }
  const light = surface(unit, 18.6, 7.4, -15.5, 4, 2, () => {
    rect(
      0,
      0,
      4,
      2,
      state.cooling.running === 'aircon' ? '#7dffd0' : '#6b5f70',
    );
  });
  light.rotation.y = Math.PI / 2;

  // The changeover timer above its outlet, with a cord to each machine
  const box0 = places.switcher;
  const timer = group(wall, 'switcher', 0, box0.y, box0.z);
  box(timer, 3, 2, 0, 5, 21, 16, '#f4ecdc', 1.2);
  box(timer, 2.6, -15, 0, 3, 9, 15, '#fff8ea', 0.8);
  for (const u of [-3.8, 3.8]) {
    box(timer, 5, -15, u, 3, 5, 5, black, 0.7);
    box(timer, 4.4, -12.6, u, 0.4, 0.8, 3, '#8f8092');
  }
  const face = surface(timer, 5.7, 2, 0, 28, 36, (t, pan) => {
    const { running, auto } = state.cooling;
    rect(0, 0, 28, 36, '#fff8ea');
    rect(4, 3, 8, 5, running === 'aircon' ? '#48c8ff' : '#9a8f9c');
    rect(16, 3, 8, 5, running === 'fan' ? '#ff9f3f' : '#9a8f9c');
    oval(14, 21, 11, 11, auto ? '#3b7f8c' : '#8b8090', ink);
    oval(14, 21, 8, 8, '#fff5d3');
    const a = 2 * Math.PI * pan;
    line([14, 21], [14 + 7 * Math.sin(a), 21 - 7 * Math.cos(a)], '#d8493f', 2);
  });
  face.scale.setScalar(0.5);
  face.rotation.y = Math.PI / 2;
  const cord = (parent, points, color) =>
    points
      .slice(1)
      .forEach((point, i) => rod(parent, points[i], point, 0.7, color));
  const [ty, tz] = [box0.y - 17, box0.z];
  const slack = [
    [2, y - 14, z + 24],
    [2, y - 22, z + 27],
    [2, ty + 12, tz - 11],
    [3, ty - 4, tz - 8],
    [6, ty, tz - 4],
  ];
  cord(wall, slack, '#f4ecdc');
  cord(
    wall,
    [
      [6, ty, tz + 4],
      [4, ty - 12, tz + 6],
      [5, 12, tz + 2],
      [7, 1.4, tz - 5],
    ],
    black,
  );
  cord(
    root,
    [
      [7, 1.4, tz - 5],
      [20, 1, tz - 11],
      [places.fan.x - 6, 1, places.fan.z + 12],
    ],
    black,
  );
  let shown;
  return (now) => {
    const swing = louvers(state, now);
    for (const vane of vanes) vane.rotation.y = swing * 0.7;
    const { running, auto } = state.cooling;
    // The dial moves in small clicks. Repaint only when it does.
    const step = Math.floor(dial(state, now) * 40) / 40;
    const next = [running, auto, step].join();
    if (next !== shown) {
      shown = next;
      light.paint();
      face.paint(0, step);
    }
    return running !== null;
  };
}

/**
 * Wisps of air that circulate around the room.
 * @param {OfficeState} state
 */
export function breeze(root, state) {
  // Two lines, one above the other, make a stroke two pixels thick.
  const pairs = wisps * (trail - 1) * 4;
  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(pairs * 3), 3);
  const colors = new T.BufferAttribute(new Float32Array(pairs * 4), 4);
  geometry.setAttribute('position', positions);
  geometry.setAttribute('color', colors);
  const lines = new T.LineSegments(
    geometry,
    new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    }),
  );
  lines.frustumCulled = false;
  lines.raycast = () => {};
  root.add(lines);
  const tint = new T.Color();
  return (now) => {
    let n = 0;
    for (let i = 0; i < wisps; i++) {
      const wisp = airflow(state, now, i);
      if (!wisp) continue;
      tint.set(wisp.color);
      wisp.points.slice(1).forEach((to, j) => {
        for (const [
          { x, y, z },
          k,
        ] of /** @type {[{ x: number, y: number, z: number }, number][]} */ ([
          [wisp.points[j], j],
          [to, j + 1],
        ])) {
          // Fade in three steps, like the rest of the palette.
          const fade = [1, 0.7, 0.4][Math.min(2, Math.floor((3 * k) / trail))];
          for (const [slot, lift] of [
            [n, 0],
            [n + 2, 1.25],
          ]) {
            positions.setXYZ(slot, x, y + lift, z);
            colors.setXYZW(slot, tint.r, tint.g, tint.b, wisp.strength * fade);
          }
          n++;
        }
        n += 2;
      });
    }
    lines.visible = n > 0;
    geometry.setDrawRange(0, n);
    positions.needsUpdate = colors.needsUpdate = true;
    return n > 0;
  };
}

function pillow(parent, x, y, z, size, color, stripe) {
  const cushion = group(parent, '', x, y, z);
  const [w, h] = size;
  box(cushion, 0, 0, 0, w, h, 9, color, 4.2);
  for (const u of [-1, 1])
    for (const v of [-1, 1])
      ball(cushion, (u * (w - 3)) / 2, (v * (h - 3)) / 2, 0, 4, 4, 4, color);
  if (stripe)
    for (const v of [-5, 0, 5])
      box(cushion, 0, v, 4.6, w - 7, 1.4, 0.8, stripe);
  else ball(cushion, 0, 0, 4.6, 3, 3, 1.6, cream);
  return cushion;
}

/**
 * The couch, plant and standing lamp, in coordinates from the far corner.
 * @param {OfficeState} state
 */
export function lounge(root, state) {
  const at = floor.w - places.couch.x;
  shadow(root, at, 0.3, 36, 176, 78);
  const couch = group(root, 'couch', at, 0, 33);
  for (const x of [-61, 61])
    for (const z of [-19, 19]) drum(couch, x, 3.5, z, 2.4, 7, walnut, 3.4, 8);
  box(couch, 0, 12, 0, 136, 12, 48, green.deep, 3);
  box(couch, 0, 8.5, 0, 138, 5, 50, walnut, 0.8);
  box(couch, 0, 35, -18, 128, 46, 13, green.base, 5);
  for (const x of [-23, 23]) box(couch, x, 34, -24.7, 1.4, 40, 0.8, green.deep);
  for (const side of [-1, 1]) {
    box(couch, side * 63, 24, 1, 15, 30, 49, green.base, 5);
    box(couch, side * 63, 38, 1, 17, 9, 51, green.soft, 4.4);
    // Seat and back cushions
    box(couch, side * 27.8, 22, 5, 54, 12, 40, green.soft, 4.4);
    box(couch, side * 27.8, 28, 5, 48, 1.4, 34, green.lit, 0.6);
    box(couch, side * 27.8, 42, -9, 53, 28, 13, green.soft, 5.5);
    for (const u of [-13, 13])
      for (const y of [37, 47])
        ball(couch, side * 27.8 + u, y, -2.4, 2.6, 2.6, 1.6, green.deep);
  }
  // A knitted blanket thrown over one arm and the corner of the seat
  const blanket = group(couch, '', 48, 0, 0);
  for (let i = 0; i < 7; i++) {
    const z = -13 + i * 5;
    const color = ['#fff0cf', indigo, '#fff0cf', '#e2765a'][i % 4];
    box(blanket, 0, 30, z, 22, 2.4, 5.1, color, 0.8);
    box(blanket, 15, 43.4, z, 19, 2.2, 5.1, color, 0.8);
    box(blanket, 24.6, 32, z, 2.2, 23, 5.1, color, 0.8);
    box(blanket, 7, 36, z, 2.4, 14, 5.1, color, 0.8);
  }
  for (let i = 0; i < 9; i++)
    box(blanket, 24.8, 18, -14 + i * 4, 1.2, 6, 1.2, '#fff0cf');
  const pillows = [
    pillow(couch, -44, 39, 5, [25, 23], '#e2694a'),
    pillow(couch, -24, 37, 8, [21, 19], '#ffd98c', '#d9823f'),
    pillow(couch, 26, 39, 4, [24, 22], '#f3ead2', '#4f9a8f'),
  ];
  const homes = pillows.map(({ position }) => position.y);
  pillows.forEach((p, i) => {
    p.rotation.set(-0.3, [0.35, 0.1, -0.2][i], [0.12, -0.16, -0.1][i]);
  });

  plant(root);
  table(root);
  const { on, halo } = standingLamp(root);
  return (now) => {
    on.visible = state.lamp;
    // By day the window outshines it.
    const daylight = state.time === 'morning' || state.time === 'day';
    halo.material.opacity = daylight ? 0.3 : 0.6;
    let moving = false;
    [...pillows, blanket].forEach((part, i) => {
      const { hop, puff } = fluffPose(state, now, i);
      part.scale.set(i < 3 ? 2 - puff : 1, puff, i < 3 ? 2 - puff : 1);
      if (i < 3) part.position.y = homes[i] + hop;
      moving ||= puff !== 1 || hop > 0;
    });
    return moving;
  };
}

/** A tall leafy plant in a woven planter at the window end of the couch. */
export function plant(root) {
  const pot = group(
    root,
    'plant',
    floor.w - places.plant.x,
    0,
    floor.d - places.plant.z,
  );
  shadow(pot, 0, 0.3, 0, 52, 52, 0.5);
  drum(pot, 0, 11, 0, 11, 20, '#c98f55', 15, 16);
  for (const y of [3.5, 8, 12.5, 17]) {
    const r = 11 + (y - 1) / 5;
    ring(pot, 0, y, 0, r, 0.8, '#93592f').rotation.x = Math.PI / 2;
  }
  ring(pot, 0, 21, 0, 14.4, 1.6, cane).rotation.x = Math.PI / 2;
  drum(pot, 0, 21, 0, 13.4, 1, '#54303a', 13.4, 16);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4;
    const tall = 44 + ((i * 17) % 40),
      reach = 9 + ((i * 11) % 17);
    const tip = [Math.cos(a) * reach, tall, Math.sin(a) * reach];
    rod(pot, [Math.cos(a) * 3, 20, Math.sin(a) * 3], tip, 0.9, '#5a7d3c');
    // Broad leaves with a pale rib, hanging outwards from each stem
    const leaf = group(pot, '', ...tip);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.set(0.75 + (i % 3) * 0.22, Math.PI / 2 - a, 0);
    const size = 1 + (i % 4) * 0.13;
    ball(leaf, 0, 0, 6 * size, 15 * size, 1.8, 21 * size, foliage[i % 4]);
    box(leaf, 0, 1, 6 * size, 0.9, 0.7, 17 * size, '#b9dc85');
  }
}

/** A small cane drum with a hardwood top and a book on it. */
export function table(root) {
  const { x, y, z } = places.table;
  const g = group(root, '', floor.w - x, 0, floor.d - z);
  shadow(g, 0, 0.3, 0, 42, 42, 0.5);
  drum(g, 0, 1.5, 0, 13, 3, walnut, 13, 24);
  drum(g, 0, 12, 0, 12.4, y - 5, cane, 12.4, 24);
  const at = (a, h) => [12.5 * Math.cos(a), h, 12.5 * Math.sin(a)];
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    // Two straight halves keep each strand on the curve.
    for (const s of [-0.4, 0.4]) {
      rod(g, at(a, 3), at(a + s, 11.5), 0.45, weave);
      rod(g, at(a + s, 11.5), at(a + 2 * s, 20), 0.45, weave);
    }
  }
  drum(g, 0, y - 2.6, 0, 14, 3, honey, 14, 24);
  drum(g, 0, y - 0.8, 0, 12.8, 1.2, '#a8563a', 12.8, 24);
  const book = group(g, '', -1, y, 1);
  book.rotation.y = 0.5;
  box(book, 0, 1.4, 0, 14, 2, 10, cream);
  for (const h of [0.4, 2.7]) box(book, 0, h, 0, 15, 0.7, 11, indigo);
}

/** A framed handwoven cloth on the wall above the couch. */
export function wallHanging(wall) {
  const x = floor.w - places.couch.x;
  const { w, h } = cloths;
  box(wall, x, 99, 2, w + 8, h + 8, 4, walnut, 0.8);
  surface(wall, x, 99, 4.2, w, h, weaving, true).paint();
}

/** A slim brass pole with a fabric shade at the door end of the couch. */
function standingLamp(root) {
  const lamp = group(root, 'lamp', 46, 0, 29);
  shadow(lamp, 0, 0.3, 0, 40, 40, 0.5);
  drum(lamp, 0, 1.6, 0, 12, 3.2, '#a8683c', 11, 20);
  drum(lamp, 0, 3.6, 0, 6, 1.6, brass, 3, 16);
  drum(lamp, 0, 52, 0, 1.4, 98, brass);
  drum(lamp, 0, 110, 0, 17, 25, '#ffe9c4', 12.5, 20);
  ring(lamp, 0, 97.8, 0, 17, 0.9, '#d98b4f').rotation.x = Math.PI / 2;
  ring(lamp, 0, 122.4, 0, 12.5, 0.8, '#d98b4f').rotation.x = Math.PI / 2;
  drum(lamp, 0, 124.5, 0, 1.6, 4, brass);
  rod(lamp, [7, 97, 9], [7, 87, 9], 0.4, brass);
  ball(lamp, 7, 86, 9, 2.4, 2.4, 2.4, brass);
  const on = group(lamp);
  drum(on, 0, 97.4, 0, 15.4, 0.8, '#fff6c8', 15.4, 20);
  // The shade glows through its fabric.
  const shade = new T.Mesh(
    new T.CylinderGeometry(12.7, 17.2, 25.2, 20, 1, true),
    new T.MeshBasicMaterial({ color: '#ffd48a' }),
  );
  shade.position.y = 110;
  on.add(shade);
  // The bulb shows brightest low in the shade and through its open top.
  const bright = (geometry, y, color) => {
    const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ color }));
    mesh.position.y = y;
    on.add(mesh);
  };
  bright(
    new T.CylinderGeometry(15.4, 17.25, 10, 20, 1, true),
    102.4,
    '#ffe7ad',
  );
  bright(new T.CylinderGeometry(11.9, 11.9, 0.4, 20), 122.8, '#fff3c4');
  return { on, halo: glow(on, 0, 108, 0, 105, '#ff9e42', 0.6) };
}

/** The hobby cabinet: books, cartridges, decks and cards behind open shelves. */
export function cabinet(root) {
  const g = group(root, 'cabinet', 0, 0, floor.d - places.cabinet.z);
  shadow(g, 17, 0.3, 0, 50, 104);
  box(g, 1.5, 68, 0, 3, 132, 88, dark);
  for (const z of [-44, 44]) box(g, 14, 67, z, 27, 134, 4, rosewood, 0.8);
  for (const y of [3, 37, 67, 97]) box(g, 14, y, 0, 26, 4, 85, honey, 0.8);
  box(g, 14.5, 133, 0, 31, 5, 95, honey, 1.2);
  box(g, 14, 2.5, 0, 25, 5, 88, walnut);
  // Cupboard doors below the open shelves
  for (const side of [-1, 1]) {
    box(g, 26, 20, side * 21, 3, 29, 40, rosewood, 0.9);
    const door = surface(
      g,
      27.7,
      20,
      side * 21,
      31,
      21,
      () => caning(31, 21),
      true,
    );
    door.rotation.y = Math.PI / 2;
    door.paint();
    ball(g, 29, 21, side * 4.5, 3, 3, 3, brass);
  }
  // Books, some leaning at the end of the row
  const spines = [
    '#2f5d86',
    '#a8443c',
    '#e0a94b',
    '#4c7f59',
    '#6d5a94',
    '#c4663d',
    '#3f7f8c',
  ];
  for (let i = 0; i < 11; i++) {
    const h = 17 + ((i * 7) % 8),
      z = 38 - i * 5.4;
    box(g, 14, 39 + h / 2, z, 17, h, 4.8, spines[i % 7], 0.4);
    for (const y of [43, 35 + h]) box(g, 22.7, y, z, 0.5, 1, 4, brass);
  }
  const lean = box(g, 14, 49, -25, 16, 20, 4.8, spines[2], 0.4);
  lean.rotation.x = 0.3;
  for (const [i, y] of [41, 45.5].entries())
    box(g, 13, y, -35.5, 16, 4, 11, spines[i * 3 + 1], 0.4);
  // Cartridges with their labels out, beside a handheld of no particular make
  const labels = ['#5b5674', '#a84a45', '#4a7a5c', '#d9a441', '#3b6f9c'];
  for (let i = 0; i < 9; i++) {
    const z = 37 - i * 6;
    box(g, 15, 76.5, z, 13, 15, 5, labels[i % 5], 0.7);
    box(g, 21.7, 77.5, z, 0.6, 8, 3.4, i % 2 ? cream : '#8be0d8');
  }
  const portable = group(g, '', 16, 78, -27);
  portable.rotation.z = -0.16;
  box(portable, 0, 0, 0, 5, 18, 13, '#d8cfe0', 1.6);
  box(portable, 2.6, 3.5, 0, 0.6, 7, 9, '#4f7a5a');
  box(portable, 2.6, -4, 3, 0.8, 1.6, 4, ink);
  for (const z of [-2, -4.5]) ball(portable, 2.8, -4.4, z, 1, 2, 2, '#c94f6a');
  // Decks of cards in their boxes, then collectible cards on small stands
  for (const [i, color] of ['#6a63b5', '#c9563f', '#4f8a54'].entries()) {
    box(g, 14, 104.6, 34 - i * 11, 7, 12, 9, color, 0.5);
    box(g, 17.8, 105, 34 - i * 11, 0.5, 6, 5, cream);
  }
  box(g, 15, 101, 34, 8, 1, 9, cream);
  for (const [i, item] of shelves[3].items.entries()) {
    const stand = group(g, '', 18, 99, -3 - i * 15.5);
    stand.rotation.z = 0.14;
    box(stand, 0, 1, 0, 6, 2, 11, walnut, 0.4);
    box(stand, -0.8, 12, 0, 1, 20.6, 15, '#f7ead0');
    const face = surface(
      stand,
      0,
      12,
      0,
      cardWidth,
      cardHeight,
      item.draw,
      true,
    );
    face.scale.setScalar(0.2);
    face.rotation.y = Math.PI / 2;
    face.paint();
  }
  // Boxes of board games on top
  for (const [
    y,
    z,
    d,
    color,
  ] of /** @type {[number, number, number, string][]} */ ([
    [139, -20, 34, '#3f7f8c'],
    [145, -18, 30, '#d9823f'],
    [139.5, 22, 24, '#8d4a6d'],
  ])) {
    box(g, 14, y, z, 21, 6, d, color, 0.7);
    box(g, 24.8, y, z, 0.5, 2.4, d - 10, cream);
  }
}

/** A bench by the door for everything that goes out: the laptop bag on top,
 * shoes and slippers below, and pegs for an umbrella, keys and a cap. */
/** @param {OfficeState} state */
export function entry(wall, state) {
  const g = group(wall, '', 0, 0, floor.d - bench);
  shadow(g, 14, 0.3, 0, 42, 60);
  for (const x of [4, 22])
    for (const z of [-20, 20]) box(g, x, 11, z, 3, 22, 3, rosewood);
  box(g, 13, 20, 0, 19, 3, 42, rosewood);
  for (const [y, w, d] of [
    [6, 21, 43],
    [24, 24, 46],
  ])
    for (const u of [-1, 0, 1])
      box(g, 13 + (u * w) / 3, y, 0, w / 3 - 0.8, y > 9 ? 4 : 2, d, honey, 0.4);
  for (const z of [13, 6]) {
    box(g, 14, 8, z, 15, 2, 5.4, cream, 0.6);
    box(g, 11, 11, z, 9, 5, 5, indigo, 1.4);
    box(g, 18, 10, z, 6, 3, 5, cream, 1);
  }
  for (const z of [-7, -14]) {
    box(g, 14, 7.8, z, 15, 1.6, 5.6, '#3f7a78', 0.4);
    rod(g, [13, 8.4, z - 2.4], [17, 10.4, z], 0.7, cream);
    rod(g, [13, 8.4, z + 2.4], [17, 10.4, z], 0.7, cream);
  }
  box(g, 1.5, 104, -7, 3, 5, 34, honey, 0.6);
  for (const z of [-18, -8, 3]) rod(g, [2, 104, z], [7, 105.5, z], 0.9, brass);
  // The umbrella hangs from its handle, rolled up.
  ring(g, 6, 102, -18, 2.6, 0.9, walnut).rotation.y = Math.PI / 2;
  rod(g, [6, 99, -18], [6, 91, -18], 0.9, walnut);
  drum(g, 6, 75, -18, 1.2, 33, '#e0a94b', 3.8, 8);
  drum(g, 6, 84, -18, 3.6, 2, '#a8683c', 3.8, 8);
  rod(g, [6, 59, -18], [6, 54, -18], 0.6, brass);
  for (const u of [-1.6, 1.6])
    rod(g, [6, 104, -8], [6, 91, -8 + u], 0.5, '#c9563f');
  for (const u of [-1.5, 1.2]) box(g, 6, 88, -8 + u, 0.8, 5, 1.8, brass);
  ball(g, 6, 99, 3, 11, 11, 13, green.base);
  ball(g, 10, 94.5, 3, 4, 8, 12, green.deep);

  const bag = group(
    g,
    'bag',
    13,
    26,
    floor.d - places.bag.z - (floor.d - bench),
  );
  bag.rotation.y = Math.PI / 2;
  bag.scale.setScalar(0.8);
  for (const z of [-5, 5]) ring(bag, 0, 31, z, 8, 1.8, walnut);
  box(bag, 0, 16, 0, 45, 31, 15, '#322d42', 3);
  box(bag, 0, 13, 8, 40, 20, 4, '#4a4661', 2);
  box(bag, 0, 21, 10, 34, 1.2, 1, black);
  for (const x of [-12, 12]) {
    box(bag, x, 20, 11, 4, 11, 1, walnut, 0.5);
    box(bag, x, 19, 12, 5, 3, 1, brass);
  }
  for (let i = 0; i < 5; i++)
    box(bag, 15, 20 - i * 2, 11, 2, 2, 1, i % 2 ? '#75e4d7' : '#ff8248');
  const open = group(bag);
  box(open, -6, 37, 0, 19, 15, 5, '#e77b32', 1);
  box(open, -6, 44, 0, 17, 1, 3, cream);
  ring(open, 11, 35, 0, 4, 1.6, '#c9c2d6');
  box(open, 15, 35, 3, 4, 8, 3, cream);
  return () => {
    open.visible = state.bagOpen;
    return false;
  };
}

/**
 * The door, a jacket on a hanger, and the hallway behind it.
 * @param {OfficeState} state
 */
export function door(root, state) {
  const g = group(root, 'door', 0, 0, floor.d - places.door.z - 30);
  for (const z of [-3, 63]) box(g, 1.5, 70.5, z, 6, 141, 6, walnut, 1);
  box(g, 1.5, 142, 30, 7, 6, 74, walnut, 1);
  box(g, 2, 146, 30, 9, 2, 78, oak, 0.6);
  box(g, 1.6, 0.6, 30, 7, 1.4, 60, oak);
  const hall = surface(g, 2.7, 69, 30, 60, 138, () => {
    rect(
      0,
      0,
      60,
      138,
      gradient(0, 0, 0, 138, ['#5b3148', '#a65a48', '#ffbf72']),
    );
    rect(0, 120, 60, 18, '#5f2f3a');
  });
  hall.rotation.y = Math.PI / 2;
  hall.paint();
  const leaf = group(g, '', 3.4, 0, 0);
  box(leaf, 0, 69.5, 30, 3.6, 136, 59, '#4f9490', 0.8);
  for (const [y, h] of [
    [33, 46],
    [99, 62],
  ])
    for (const z of [16.5, 43.5]) {
      box(leaf, 1.9, y, z, 1, h, 20, '#3b7a7b');
      box(leaf, 2.3, y, z, 1, h - 6, 14, '#74b3a6', 0.4);
    }
  drum(leaf, 2.6, 62, 53, 3, 1, brass).rotation.z = Math.PI / 2;
  ball(leaf, 5.4, 62, 53, 5.4, 5.4, 5.4, brass);
  // The jacket swings from the hook, so the hanger is its pivot.
  box(leaf, 2.4, 124, 28, 1.4, 6, 4, brass, 0.4);
  rod(leaf, [2.6, 123, 28], [7, 124, 28], 0.9, brass);
  const coat = group(leaf, '', 7, 124, 28);
  ring(coat, 0, -1.6, 0, 2, 0.55, '#d9cbbd').rotation.y = Math.PI / 2;
  for (const s of [-1, 1]) rod(coat, [0, -4, 0], [0, -10, s * 15], 1.1, oak);
  // A dark grey denim work jacket, buttoned up, with a flap on each pocket
  const denim = '#565a66',
    slate = '#3b3e49',
    stitch = '#a9a6a4';
  box(coat, -0.6, -29, 0, 5, 40, 27, slate, 2);
  for (const s of [-1, 1]) {
    const front = box(coat, 2.6, -30, s * 7.2, 4, 42, 13.4, denim, 1.6);
    front.rotation.y = s * -0.06;
    // Chest pocket with a pointed flap, and a hand pocket below
    box(coat, 4.8, -23, s * 8, 0.8, 9, 8, '#646975');
    box(coat, 5.4, -19.4, s * 8, 0.8, 3, 8.6, slate);
    ball(coat, 6, -20.4, s * 8, 1, 1.6, 1.6, brass);
    box(coat, 4.8, -41, s * 8.6, 0.8, 9, 7, '#4c505c');
    box(coat, 5, -36.6, s * 8.6, 0.8, 0.8, 7, stitch);
    box(coat, 4.9, -14.6, s * 8, 0.6, 0.8, 11, stitch);
    rod(coat, [0, -12, s * 14], [1, -42, s * 19], 4.2, denim);
    rod(coat, [1, -42, s * 19], [1, -46, s * 19.6], 4.5, slate);
    const collar = box(coat, 3.6, -9.8, s * 4.6, 4.4, 5, 9.4, slate, 1.4);
    collar.rotation.x = s * 0.5;
  }
  // Placket and buttons
  box(coat, 4.9, -31, 0, 1, 39, 3.4, '#4c505c');
  for (let y = -16; y > -50; y -= 8) ball(coat, 5.6, y, 0, 1, 1.8, 1.8, brass);
  box(coat, 3, -50, 0, 4.4, 3, 27, slate, 0.8);
  return (now) => {
    const { angle, sway } = doorPose(state, now);
    leaf.rotation.y = angle;
    coat.rotation.x = sway;
    return angle !== (state.door.open ? 0.44 : 0) || sway !== 0;
  };
}
