import { display, line, rect, poly, face, oval, gradient, ink } from './pixel';
import { deskWork } from './hamster/routine';
/** @import { OfficeState } from './state' */

export const monitor = { x: 132, y: 130, w: 72, h: 40 };
export const portrait = { x: 199, y: 113, w: 36, h: 68 };

export function activity(time) {
  if (time === 'morning') return 'work';
  if (time === 'day') return 'meeting';
  return 'evening';
}

const white = '#fff7ea';
const navy = '#172040';
const red = '#ff324e';
const mint = '#6fface';
const blue = '#78cfff';
const lilac = '#d69dff';
const amber = '#ffca64';

function frame({ x, y, w, h }, sleeping, powered, paint) {
  const left = x - w / 2,
    top = y - h / 2 + w / 4;
  const at = (u, v) => [left + u, top + v - u / 2];
  face(at(-4, h + 2), at(w + 2, h + 2), h + 5, '#453650', ink);
  face(at(-2, h + 3), at(w + 2, h + 3), h + 5, '#121326', '#181227');
  line(at(-3, -3), at(w + 1, -3), '#9c93a9');
  line(at(-3, -2), at(-3, h + 1), '#5b536f');
  if (powered && !sleeping) display(left, top, w, h, -0.5, paint);
  else if (powered) {
    // Moon and amber standby LED distinguish sleep from the manual power switch.
    oval(x, y, 4, 4, amber);
    oval(x + 2, y - 1, 3, 3, '#121326');
  }
  rect(...at(w / 2 - 3, h + 2), 6, 1, '#59647e');
  rect(
    ...at(w - 4, h + 1),
    2,
    1,
    powered ? (sleeping ? amber : mint) : '#584359',
  );
}

function titlebar(w, laptop) {
  rect(0, 0, w, 4, laptop ? '#574565' : '#344361');
  [red, amber, mint].forEach((color, i) => rect(2 + i * 3, 1, 2, 2, color));
  rect(w - 7, 1, 5, 1, '#9399b3');
}

function island(x, y, w, h, dusk, t = 0) {
  const sea = dusk ? '#62438d' : '#229bcc';
  rect(
    x,
    y,
    w,
    h,
    gradient(
      0,
      y,
      0,
      y + h,
      dusk
        ? ['#5550a7', '#ff8090', '#f5b449']
        : ['#38adf4', '#79fafa', '#f5e594'],
    ),
  );
  oval(
    x + w * 0.7,
    y + Math.round(h * 0.37),
    Math.floor(h / 5),
    Math.floor(h / 5),
    '#fff5bd',
  );
  const horizon = y + Math.floor(h * 0.7);
  rect(x, horizon, w, y + h - horizon, sea);
  for (let i = 0; i < 3; i++)
    rect(
      x + w * 0.6 + Math.sin(t * 3 + i * 2) * 2,
      horizon + i * 2,
      Math.min(5, w / 4),
      1,
      '#ffdf96',
    );
  for (const k of [0, 1]) {
    const base = horizon + k * 2;
    poly(
      [
        [x, base],
        [x, base - h * 0.34],
        [x + w * 0.17, base - h * (k ? 0.23 : 0.48)],
        [x + w * 0.34, base - h * 0.25],
        [x + w * (k ? 0.51 : 0.64), base],
      ],
      k ? '#202e57' : dusk ? '#69488a' : '#3671a7',
    );
  }
}

function code(x, y, count, laptop) {
  const palette = laptop
    ? [amber, lilac, '#ff8095', blue]
    : [lilac, blue, mint, amber];
  for (let i = 0; i < count; i++) {
    const v = y + i * 3;
    rect(x, v, 2, 1, '#748098');
    if (i % 6 === 5) continue;
    const u = x + 4 + (i % 5 === 0 ? 0 : i % 5 === 2 ? 4 : 2);
    rect(u, v, 3 + (i % 3), 1, palette[i % 4]);
    rect(u + 6, v, 3 + ((i * 7) % 5), 1, palette[(i + 1) % 4]);
    if (i % 3 === 0) rect(u + 14, v, 3, 1, white);
  }
}

function website(laptop, t) {
  rect(0, 0, 72, 40, '#eff4ff');
  titlebar(72, laptop);
  rect(0, 4, 72, 4, '#b5c8e2');
  rect(2, 5, 2, 2, navy);
  rect(6, 5, 2, 2, navy);
  rect(11, 5, 47, 2, white);
  rect(14, 5, 14, 1, '#91a7c2');
  // Site preview beside the inspector and styles pane
  rect(3, 10, 10, 2, '#254086');
  for (let i = 0; i < 3; i++) rect(25 + i * 6, 10, 4, 1, '#6582a8');
  rect(3, 16, 14, 2, navy);
  rect(3, 19, 10, 2, navy);
  for (let i = 0; i < 2; i++) rect(3, 23 + i * 2, 14 - i * 4, 1, '#7292b0');
  rect(3, 28, 10, 3, laptop ? '#e8666a' : '#237ced');
  island(20, 14, 22, 17, laptop, t);
  for (let i = 0; i < 3; i++) rect(3 + i * 14, 34, 11, 5, '#b9d1f8');
  rect(45, 8, 27, 32, navy);
  rect(45, 8, 27, 5, '#40557b');
  rect(47, 10, 3, 1, white);
  rect(52, 10, 7, 1, blue);
  rect(52, 12, 8, 1, blue);
  // The browser inspector follows the pointer between page elements.
  const step = Math.floor(t / 1.8) % 4;
  const [x, y, w, h] = [
    [2, 15, 16, 7],
    [2, 27, 12, 5],
    [19, 13, 24, 19],
    [16, 33, 13, 7],
  ][step];
  rect(x, y, w, h, '#439eff4a');
  rect(x, y, w, 1, blue);
  rect(x, y + h - 1, w, 1, blue);
  rect(45, 14 + step * 3, 27, 3, '#2560a7');
  code(47, 15, 4, laptop);
  rect(45, 27, 27, 3, '#40557b');
  rect(48, 28, 9, 1, white);
  code(47, 31, 3, !laptop);
  const u = x + w - 5,
    v = y + 1;
  poly(
    [
      [u, v],
      [u + 1, v + 5],
      [u + 2, v + 3],
      [u + 4, v + 3],
    ],
    white,
    ink,
  );
}

function editor(laptop, t) {
  rect(0, 0, 36, 68, laptop ? '#291f36' : '#151b38');
  titlebar(36, laptop);
  rect(0, 4, 5, 61, '#2f3454');
  for (let i = 0; i < 6; i++)
    rect(1, 6 + i * 5, 3, 3, i === 0 ? white : '#8686a9');
  rect(6, 5, 12, 3, '#48516f');
  rect(7, 6, 2, 1, amber);
  rect(10, 6, 6, 1, white);
  const row = 6 + (Math.floor(t / 2) % 5);
  const y = 10 + 3 * row;
  rect(6, y - 1, 30, 3, '#334568');
  code(7, 10, 14, laptop);
  const caret = 11 + Math.min(19, Math.floor((t % 2) * 13));
  rect(caret, y, 36 - caret, 1, '#334568');
  if (t % 1 < 0.6) rect(caret, y - 1, 1, 3, white);
  rect(5, 52, 31, 1, '#565370');
  rect(7, 54, 8, 1, white);
  for (let i = 0; i < 3; i++) {
    rect(7, 57 + i * 3, 2, 1, mint);
    rect(
      11,
      57 + i * 3,
      i === 2 ? Math.min(18, (t % 3) * 10) : 11 + i * 2,
      1,
      '#909bbd',
    );
  }
  rect(0, 65, 36, 3, laptop ? '#a64495' : '#2776dd');
  rect(3, 66, 8, 1, white);
  rect(24, 66, 9, 1, white);
}

function meeting(laptop, t) {
  rect(0, 0, 72, 40, '#12142a');
  const backdrops = ['#f59976', '#7394df', '#b089d8', '#56bba2'];
  for (let i = 0; i < 4; i++) {
    const who = (i + (laptop ? 1 : 0)) % 4;
    const x = 18 + (i % 2) * 35,
      y = 8 + Math.floor(i / 2) * 16;
    const speaking = who === Math.floor(t / 3) % 4;
    if (speaking) rect(x - 17, y - 8, 35, 17, mint);
    rect(x - 16, y - 7, 33, 15, backdrops[who]);
    const hair = ['#432139', '#261b28', '#873c38', '#231d3a'][who];
    oval(x, y, 6, 6, hair);
    if (who % 2 === 0) rect(x - 6, y, 13, 6, hair);
    const skin = ['#ffd296', '#cd7e57', '#ffe1c5', '#f1ac7b'][who];
    oval(x, y + 1, 4, 4, skin);
    oval(x - 2, y - 3, 3, 1, hair);
    for (const u of [-2, 2])
      rect(x + u, y, 1, (t + who * 1.3) % 4 < 0.2 ? 1 : 2, ink);
    rect(x - 1, y + 3, 3, speaking && Math.sin(t * 16) > 0 ? 2 : 1, '#b24a56');
    poly(
      [
        [x - 9, y + 8],
        [x - 6, y + 5],
        [x + 6, y + 5],
        [x + 9, y + 8],
      ],
      [navy, white, '#723651', '#1d536d'][who],
    );
    rect(x - 15, y + 5, 6, 2, navy);
    if (speaking)
      for (let j = 0; j < 3; j++) {
        const h = 2 + Math.round(Math.sin(t * 7 + j * 2));
        rect(x - 15 + j * 2, y + 6 - h, 1, h, mint);
      }
  }
  for (let i = 0; i < 4; i++) oval(24 + 6 * i, 36, 2, 2, '#566182');
  rect(47, 34, 8, 5, red);
  rect(49, 36, 4, 1, white);
}

function teamChat(laptop, t) {
  rect(0, 0, 36, 68, '#fff5f0');
  rect(0, 0, 36, 5, '#1c3a52');
  rect(0, 5, 10, 63, '#24526b');
  rect(2, 7, 6, 4, white);
  rect(0, laptop ? 20 : 16, 10, 4, '#20a69e');
  for (let i = 0; i < 8; i++) rect(2, 13 + i * 4, i % 2 ? 6 : 4, 1, '#b9dbe0');
  rect(12, 7, 11, 2, '#403351');
  rect(10, 11, 26, 1, '#ccb7d0');
  const colors = [red, '#34a798', '#a1599e', '#338ade'];
  for (let i = 0; i < 4; i++) {
    const person = (Math.floor(t / 4) + i) % 4;
    const y = 14 + i * 10;
    rect(12, y, 4, 4, colors[person]);
    rect(17, y, 8, 1, navy);
    if (i === 3 && t % 4 < 2) {
      for (let j = 0; j < 3; j++)
        rect(17 + j * 3, y + 4 + Math.sin(t * 6 - j), 2, 2, '#8d768d');
    } else {
      rect(17, y + 3, 17 - person, 1, '#8d768d');
      rect(17, y + 5, 6 + person * 2, 1, '#8d768d');
      if (person === 1) rect(17, y + 7, 5, 2, '#f59441');
    }
  }
  rect(12, 55, 22, 10, '#ab93af');
  rect(13, 56, 20, 8, white);
  rect(15, 58, Math.min(15, (t % 4) * 5), 1, '#856c91');
  rect(29, 61, 3, 2, '#159578');
}

function video(laptop, t) {
  rect(0, 0, 72, 40, '#0e1023');
  rect(2, 1, 7, 4, '#7a5cd6');
  rect(5, 2, 2, 2, white);
  rect(10, 2, 9, 2, white);
  rect(26, 1, 25, 3, '#42435b');
  island(2, 6, 48, 24, !laptop, t);
  // A sailboat crosses the bay once per clip. Reflections move with it.
  const phase = (t % 16) / 16;
  const boat = 8 + phase * 36;
  const water = 25 + Math.sin(t * 2) * 0.7;
  rect(boat - 6, water + 2, 7, 1, '#ffdbc1');
  rect(boat - 4, water, 9, 2, '#362347');
  poly(
    [
      [boat, water - 9],
      [boat - 4, water - 1],
      [boat, water - 1],
    ],
    white,
  );
  poly(
    [
      [boat + 1, water - 7],
      [boat + 4, water - 1],
      [boat + 1, water - 1],
    ],
    amber,
  );
  for (let i = 0; i < 2; i++) {
    const x = 35 + 5 * i - 24 * phase;
    const y = 11 + 3 * i;
    rect(x, y, 1, 1, navy);
    const flap = Math.sin(t * 5 + i) > 0 ? 1 : -1;
    for (const dx of [-1, 1]) rect(x + dx, y + flap, 1, 1, navy);
  }
  rect(2, 30, 48, 1, '#817985');
  rect(2, 30, 48 * phase, 1, red);
  rect(2 + 46 * phase, 29, 2, 3, red);

  rect(3, 33, 29, 2, white);
  rect(3, 37, 16, 1, '#a69fb8');
  ['#629cdf', '#b86f9c', '#ffb35d', '#46bfa9'].forEach((col, i) => {
    const y = 6 + i * 8;
    rect(52, y, 10, 6, col);
    rect(63, y, 8, 1, white);
    rect(63, y + 2, 6, 1, '#928898');
    rect(63, y + 4, 4, 1, '#928898');
  });
}

function article(laptop, t) {
  rect(0, 0, 36, 68, '#fff1da');
  const scroll = Math.floor(8 - 8 * Math.cos(t * 0.55));
  rect(4, 8 - scroll, 24, 3, navy);
  rect(4, 12 - scroll, 17, 3, navy);
  rect(4, 17 - scroll, 10, 1, '#cf5c56');
  island(4, 20 - scroll, 28, 16, !laptop);
  for (let i = 0; i < 8; i++)
    rect(4, 39 + i * 3 - scroll, i % 4 === 3 ? 15 : 28 - (i % 3), 1, '#806079');
  rect(4, 64 - scroll, 11, 1, '#394fb7');
  for (let i = 0; i < 4; i++)
    rect(4, 69 + i * 3 - scroll, 26 - i, 1, '#806079');
  rect(34, 6 + scroll * 2, 1, 15, '#cd847d');
  titlebar(36, laptop);
}
// Hammy's own work: an editor that fills as he types beside his ticket board.
function tickets({ keys, typing, pointer }) {
  rect(0, 0, 72, 40, '#151b38');
  titlebar(72, false);
  rect(0, 4, 4, 36, '#2f3454');
  const perLine = 9;
  const line = Math.floor(keys / perLine);
  const scroll = Math.max(0, line - 10);
  const palette = [lilac, blue, mint, amber];
  for (let i = scroll; i <= line; i++) {
    const v = 7 + (i - scroll) * 3;
    rect(1, v, 2, 1, '#748098');
    let u = 6 + [0, 2, 4, 4, 2, 0][i % 6];
    let left = i === line ? keys % perLine : perLine;
    for (let word = 0; left > 0; word++) {
      const size = Math.min(left, 2 + ((i * 5 + word * 3) % 3));
      rect(u, v, size * 2, 1, palette[(i + word) % 4]);
      u += size * 2 + 2;
      left -= size;
    }
    if (i === line && (!typing || keys % 2)) rect(u, v - 1, 1, 3, white);
  }
  rect(34, 4, 38, 36, '#fff1da');
  ['#e8666a', amber, '#46bfa9'].forEach((color, column) => {
    const x = 36 + column * 12;
    rect(x, 6, 10, 2, color);
    // Every burst of typing moves one more ticket to the done column.
    const done = Math.min(3, Math.floor(keys / 28));
    const cards = [3 - done, 1, 1 + done][column];
    for (let i = 0; i < cards; i++) {
      rect(x, 10 + i * 7, 10, 6, white);
      rect(x, 10 + i * 7, 1, 6, color);
      rect(x + 2, 11 + i * 7, 7, 1, '#806079');
      rect(x + 2, 13 + i * 7, 4 + ((i + column) % 3), 1, '#c7b2ad');
    }
  });
  const u = 4 + Math.round(pointer[0] * 60),
    v = 6 + Math.round(pointer[1] * 28);
  poly(
    [
      [u, v],
      [u + 1, v + 5],
      [u + 2, v + 3],
      [u + 4, v + 3],
    ],
    white,
    ink,
  );
}
export const programs = {
  work: [website, editor],
  meeting: [meeting, teamChat],
  evening: [video, article],
};
/** @param {OfficeState} state */
export function mainProgram(state, t) {
  const work = state.work && deskWork(state, performance.now());
  if (work) tickets(work);
  else programs[activity(state.time)][0](state.laptop, t);
}
/** @param {OfficeState} state */
export function mainScreen(state, t) {
  frame(monitor, state.sleeping, true, () => mainProgram(state, t));
}
/** @param {OfficeState} state */
export function sideScreen(state, t) {
  frame(portrait, state.sleeping, state.portraitOn, () =>
    programs[activity(state.time)][1](state.laptop, t),
  );
}
