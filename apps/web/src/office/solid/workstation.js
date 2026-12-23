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
import { programs, activity, mainProgram } from '../screens';
import { program } from '../gaming';
import { controller } from './interior';
import { rect, oval, gradient, ink, gold } from '../pixel';

const walnut = '#85403a',
  wood = '#c5673f',
  oak = '#e79857',
  ivory = '#ffdea6';
const black = '#211e35',
  steel = '#514963',
  silver = '#c8b5b5';

function slab(parent, x, y, z, w, d) {
  box(parent, x, y - 4, z, w, 5, d, walnut, 1);
  box(parent, x, y - 1.5, z, w + 1, 3, d + 1, oak, 0.9);
  for (let i = 0; i < 58; i++) {
    const length = 6 + ((i * 7) % 16);
    const u = ((i * 37) % 61) / 61 - 0.5,
      v = ((i * 41) % 59) / 59 - 0.5;
    const alongX = w > d;
    const a = alongX ? length : 0.65,
      b = alongX ? 0.65 : length;
    box(
      parent,
      x + u * (w - a),
      y + 0.04,
      z + v * (d - b),
      a,
      0.08,
      b,
      i % 3 ? '#d5844e' : '#f7ae64',
    );
  }
}

export function media(root, state) {
  const stand = group(root);
  for (const x of [90, 240])
    for (const z of [10, 45]) box(stand, x, 4, z, 10, 8, 9, walnut, 1);
  box(stand, 166, 8, 28, 163, 5, 46, walnut, 1);
  box(stand, 166, 21, 5, 163, 23, 3, '#442738');
  for (const x of [86, 139, 199, 244])
    box(stand, x, 21, 28, 5, 24, 46, wood, 0.8);
  for (let i = 0; i < 9; i++) {
    const h = 19 - (i % 4);
    box(
      stand,
      92 + i * 5,
      10 + h / 2,
      35,
      4.6,
      h,
      29,
      ['#3e5f96', '#c05447', '#efd37e', '#5d4980'][i % 4],
    );
    for (const y of [13, 7 + h]) box(stand, 92 + i * 5, y, 50, 4, 1, 1, ivory);
  }
  box(stand, 221.5, 21, 30, 39, 20, 42, wood, 0.9);
  box(stand, 221, 22, 52, 14, 3, 2, ink, 0.5);
  box(stand, 221, 22, 53, 10, 1, 1, gold);
  slab(stand, 166, 37, 28, 167, 50);
  for (const x of [134, 241]) {
    box(stand, x, 48, 23, 11, 22, 14, steel, 1);
    for (const y of [43, 53]) {
      drum(stand, x, y, 30, 4, 1.6, black).rotation.x = Math.PI / 2;
      ring(stand, x, y, 31, 3, 0.6, '#897493');
    }
  }
  const ps = group(root, 'ps4');
  for (const y of [14, 21]) box(ps, 169, y, 33, 51, 6, 33, steel, 1);
  box(ps, 169, 17.5, 33, 48, 1.5, 33, black);
  box(ps, 160, 21, 50, 21, 1.5, 1, black);
  const led = surface(ps, 169, 23, 50.3, 47, 2, () =>
    rect(0, 0, 47, 2, state.ps4 ? '#75efff' : '#56465b'),
  );
  const handheld = group(root, 'handheld');
  box(handheld, 110, 40, 25, 24, 6, 14, black, 1);
  box(handheld, 110, 49, 27, 42, 21, 5, black, 2);
  for (const sign of [-1, 1]) {
    box(handheld, 110 + sign * 18, 49, 27, 9, 22, 8, steel, 3);
    ball(handheld, 110 + sign * 18, 51 + sign * 2, 32, 5, 5, 3, ink);
    box(handheld, 110 + sign * 18, 44, 31, 4, 3, 1, black);
  }
  const deck = surface(handheld, 110, 49, 30, 25, 15, () => {
    rect(0, 0, 25, 15, '#0f1228');
    if (state.deckOn) {
      for (let i = 0; i < 3; i++)
        rect(2 + i * 7, 3, 6, 10, ['#f69d59', '#746beb', '#60dbbe'][i]);
      rect(7, 0, 11, 1, '#8bffdb');
    }
  });
  const gamepad = group(root, 'gamepad');
  const pad = controller(gamepad, 199, 44, 42);
  pad.rotation.x = -1.22;
  shadow(stand, 199, 37.2, 42, 43, 22);
  const tv = group(root, 'tv');
  for (const x of [155, 221]) {
    for (const dx of [-6, 6])
      rod(tv, [x, 46, 17], [x + dx, 38, 25], 1.6, black);
    shadow(stand, x, 37.2, 21, 32, 24);
  }
  box(tv, 192, 70, 15, 96, 56, 6, steel, 1.6);
  box(tv, 192, 70, 18, 94, 54, 2, black, 0.7);
  box(tv, 192, 44, 19, 10, 1, 1, silver);
  const broadcast = surface(tv, 192, 70, 19.1, 87, 48, (t) => {
    if (state.channel !== 'off') program(state, t);
    else {
      rect(0, 0, 87, 48, gradient(0, 0, 0, 48, ['#363245', '#141326']));
      for (let i = 0; i < 48; i++) {
        rect(33 - i * 0.38, i, 7, 1, '#51475a60');
        rect(43 - i * 0.38, i, 2, 1, '#51475a55');
      }
    }
  });
  return { broadcast, deck, led };
}

function monitor(root, state, side) {
  const g = group(
    root,
    side ? 'portrait' : 'computer',
    18,
    side ? 93 : 103,
    side ? 45 : 112,
  );
  const [w, h] = side ? [36, 68] : [72, 40];
  box(g, -3, 0, 0, 5, h + 7, w + 7, steel, 1.5);
  box(g, 0, 0, 0, 2, h + 5, w + 5, black, 0.8);
  box(g, 1, -h / 2 - 1.4, 0, 0.6, 1, 7, silver);
  const screen = surface(g, 1.1, 0, 0, w, h, (t) => {
    const enabled = !side || state.portraitOn;
    if (!enabled || state.sleeping) {
      rect(0, 0, w, h, '#141429');
      if (enabled) {
        oval(w / 2, h / 2, 4, 4, gold);
        oval(w / 2 + 2, h / 2 - 1, 3, 3, '#141429');
      }
    } else if (side) programs[activity(state.time)][1](state.laptop, t);
    else mainProgram(state, t);
  });
  screen.rotation.y = Math.PI / 2;
  return screen;
}

export function desk(root, state) {
  const table = group(root);
  for (const x of [9, 65])
    for (const z of [16, 188]) box(table, x, 26, z, 7, 52, 7, walnut, 0.7);
  box(table, 9, 42, 100, 6, 18, 161, walnut);
  box(table, 38, 27, 176, 56, 47, 40, walnut, 1);
  box(table, 38, 27, 196, 51, 41, 1, '#602e37');
  box(table, 38, 27, 197, 49, 39, 1, wood);
  for (const y of [10, 21, 32, 43]) {
    box(table, 38, y, 197.6, 48, 0.75, 0.4, '#9f4a3e');
    box(table, 38, y + 0.8, 197.6, 48, 0.6, 0.4, '#ed925d');
  }
  for (const x of [15, 61]) box(table, x, 27, 198, 3, 41, 1, walnut);
  for (let i = 0; i < 3; i++) {
    box(table, 65, 13 + i * 15, 176, 5, 14, 37, wood, 0.8);
    box(table, 68, 14 + i * 15, 176, 3, 3, 14, ink, 0.8);
    box(table, 69, 14 + i * 15, 176, 1.6, 1.6, 11, gold, 0.5);
  }
  slab(table, 40, 56, 106, 70, 190);
  box(table, 54, 56.5, 95, 36, 1, 86, '#543b4b', 0.5);
  box(table, 54, 57, 95, 33, 0.7, 83, '#37314a');
  box(table, 9, 59, 84, 12, 6, 15, steel, 0.8);
  drum(table, 8, 79, 84, 3, 40, black);
  for (const z of [45, 112]) rod(table, [8, 92, 84], [13, 96, z], 2.5, steel);
  const main = monitor(root, state, false),
    side = monitor(root, state, true);

  const keyboard = group(root, 'keyboard');
  box(keyboard, 54, 59, 104, 19, 3, 49, steel, 1);
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 4; j++) {
      if (j === 3 && i > 2 && i < 7) continue;
      const space = i === 2 && j === 3;
      box(
        keyboard,
        47 + j * 4.5,
        61,
        125 - (space ? 4 : i) * 4.7,
        3.7,
        2,
        space ? 22 : 3.9,
        i === 0 ? '#fa734d' : j === 3 ? '#eb9c67' : ivory,
        0.48,
      );
    }
  const mouse = group(keyboard);
  ball(mouse, 55, 60, 67, 12, 8, 8, ivory);
  box(mouse, 53, 64, 67, 4, 1, 1, black);
  const mini = group(root, 'mini');
  box(mini, 24, 61, 121, 18, 9, 19, '#ded0c4', 2);
  drum(mini, 24, 65.6, 121, 2.4, 0.5, steel);
  for (const z of [123, 126]) box(mini, 33, 61, z, 1, 1.2, 2, ink);
  const kvm = group(root, 'kvm');
  box(kvm, 31, 59.5, 80, 14, 7, 19, steel, 1.4);
  for (const z of [76, 85]) drum(kvm, 32, 63, z, 2.3, 1.6, black);
  const input = surface(kvm, 38.2, 60, 80, 17, 3, () => {
    rect(0, 0, 17, 3, '#232134');
    rect(state.laptop ? 10 : 1, 1, 6, 2, state.laptop ? '#ffbc3a' : '#4dfbd2');
  });
  input.rotation.y = Math.PI / 2;
  const status = surface(mini, 33.2, 61, 115, 2, 2, () =>
    rect(0, 0, 2, 2, state.laptop ? '#807488' : '#ffffed'),
  );
  status.rotation.y = Math.PI / 2;
  const laptop = group(root, 'laptop');
  box(laptop, 30, 57.5, 167, 23, 3, 34, silver, 1);
  box(laptop, 31, 59, 167, 15, 0.7, 30, black);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 8; j++)
      box(laptop, 26 + 4 * i, 60, 179 - j * 3.5, 3, 1, 2.6, '#988897');
  const lid = group(laptop, '', 19, 59, 167);
  lid.rotation.z = 0.16;
  box(lid, 0, 12, 0, 2, 25, 35, black, 1);
  const notebook = surface(lid, 1.1, 12, 0, 31, 21, () => {
    if (state.sleeping) {
      rect(0, 0, 31, 21, '#121326');
      oval(16, 11, 3, 3, gold);
      oval(18, 10, 2, 2, '#121326');
    } else {
      rect(
        0,
        0,
        31,
        21,
        gradient(
          0,
          0,
          0,
          21,
          state.laptop ? ['#5253de', '#ff7a95'] : ['#242c66', '#80bcff'],
        ),
      );
      if (state.laptop)
        for (let i = 0; i < 6; i++)
          rect(4 + i * 4, 17, 3, 3, i % 2 ? ivory : '#75eef9');
    }
  });
  notebook.rotation.y = Math.PI / 2;
  const phones = group(root, 'music', 51, 57, 187);
  phones.rotation.y = -0.43;
  ring(phones, 0, 3, 0, 9, 2.4, black).rotation.x = Math.PI / 2;
  ring(phones, 0, 4.8, 0, 9, 0.85, '#8b727d').rotation.x = Math.PI / 2;
  for (const sign of [-1, 1]) {
    ball(phones, sign * 7, 5, 3, 8, 10, 12, steel);
    ball(phones, sign * 5, 5, 5, 6, 8, 10, black);
    ball(phones, sign * 9, 6, 4, 3, 6, 6, walnut);
  }
  return { main, side, input, status, notebook, mouse };
}

export function accessories(root, state) {
  const light = group(root, 'lights');
  drum(light, 30, 58, 23, 8, 4, ink, 7);
  for (const [a, b] of [
    [
      [30, 60, 23],
      [24, 83, 27],
    ],
    [
      [24, 83, 27],
      [39, 106, 20],
    ],
  ]) {
    rod(light, a, b, 2, walnut);
    ball(light, ...a, 5, 6, 5, '#ffc565');
  }
  drum(light, 40, 98, 20, 10, 14, '#e96832', 4);
  drum(light, 40, 105, 20, 4.5, 3, walnut);
  ring(light, 40, 91, 20, 10, 1, gold).rotation.x = Math.PI / 2;
  const beam = group(light);
  drum(beam, 40, 90, 20, 9, 2, '#ffffae');
  glow(beam, 42, 89, 22, 75, '#ff9e36', 0.65);
  const mug = group(root, 'coffee', 49, 56, 44);
  drum(mug, 0, 7, 0, 6, 14, '#ffd58f', 7);
  ring(mug, 0, 14, 0, 6.5, 0.9, '#fff2c6').rotation.x = Math.PI / 2;
  ring(mug, 6, 8, 0, 4, 1.6, ivory);
  const drink = group(mug);
  drum(drink, 0, 14.1, 0, 5.7, 0.4, '#69333a');
  for (const u of [-1, 1]) box(mug, u, 8, 6.5, 2, 3, 1, '#de4742');
  box(mug, 0, 6, 6.5, 2, 2, 1, '#de4742');

  const bag = group(root, 'bag', 85, 0, 164);
  bag.rotation.y = 1.04;
  shadow(bag, 0, 2.3, 0, 63, 27);
  for (const z of [-5, 5]) ring(bag, 0, 31, z, 8, 1.8, walnut);
  box(bag, 0, 16, 0, 45, 31, 15, '#322d42', 3);
  box(bag, 0, 13, 8, 40, 20, 4, '#4a4661', 2);
  box(bag, 0, 21, 10, 34, 1.2, 1, black);
  for (const x of [-12, 12]) {
    box(bag, x, 20, 11, 4, 11, 1, walnut, 0.5);
    box(bag, x, 19, 12, 5, 3, 1, gold);
  }
  for (let i = 0; i < 5; i++)
    box(bag, 15, 20 - i * 2, 11, 2, 2, 1, i % 2 ? '#75e4d7' : '#ff8248');
  const open = group(bag);
  box(open, -6, 37, 0, 19, 15, 5, '#e77b32', 1);
  box(open, -6, 44, 0, 17, 1, 3, ivory);
  ring(open, 11, 35, 0, 4, 1.6, silver);
  box(open, 15, 35, 3, 4, 8, 3, ivory);
  return () => {
    beam.visible = state.lights;
    mug.visible = state.time === 'morning';
    drink.visible = !state.empty;
    open.visible = state.bagOpen;
  };
}
